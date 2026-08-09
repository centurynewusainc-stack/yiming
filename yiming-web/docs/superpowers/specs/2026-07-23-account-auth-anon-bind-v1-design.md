# 正式账号与匿名数据绑定 v1 设计说明

对应总纲：`2026-07-16-ai-destiny-os-product-expectation-v2.md` 第 14 节第 4 项「匿名账号向正式账号过渡」。
本刀是「持续陪伴」（每日/每周/时间轴）的前置：先有可信账号与数据模型，再谈档案云化与时间引擎。

## 目标

1. 用户可以用邮箱 + 密码注册 / 登录正式账号
2. 注册 / 登录后，本机匿名数据（云端咨询记录、分享快照）可一次性绑定到账号
3. 登录态下，云端咨询记录与分享快照按账号 owner 读写，跨设备可见
4. 未登录路径完全不变（匿名本机 + 匿名云同步继续可用）

## 不做（按总纲后置）

- OAuth / 手机号 / 验证码 / 找回密码
- 出生档案、记忆时间线的云端同步（本刀仅咨询记录与分享快照换 owner）
- 每日运势、时间轴、多 Agent、RAG、企业版
- 前端路由级鉴权（本刀账号区只挂在 Profile 页）

## 现状

- 云端数据 owner 是匿名 ID：本机 `yiming-anon-user-id`（客户端生成 `anon_*`）或服务端 `POST /api/anonymous-users` 创建的 `anon_*`
- `POST /api/consultations/sync` 不校验 owner 存在性；`POST /api/share-snapshots` 校验匿名用户存在
- 后端状态为单文件 `backend/data/share-state.json`（原子写），无账号概念

## 方案

### 账号模型

独立状态文件 `backend/data/auth-state.json`（沿用 shareStore 原子写模式，env `AUTH_STATE_FILE` 可覆盖）：

```json
{
  "users": [
    {
      "id": "user_<ts>_<rand>",
      "email": "a@b.com",
      "passwordHash": "<scrypt hex>",
      "salt": "<hex>",
      "createdAt": 0,
      "lastLoginAt": 0,
      "boundAnonymousOwnerIds": ["anon_..."]
    }
  ],
  "sessions": [
    { "token": "<48 hex>", "userId": "user_...", "createdAt": 0, "expiresAt": 0 }
  ]
}
```

- 密码哈希：node:crypto `scrypt`（N=16384, r=8, p=1, 64B），随机 16B salt；校验用 `timingSafeEqual`。无新依赖。
- 会话：不透明 token（`randomBytes(24).toString('hex')`），有效期 30 天；`Authorization: Bearer <token>`。
- 账号 owner id 即 `user.id`（`user_*` 前缀与 `anon_*` 天然区分）。

### 端点

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | `{ email, password, anonymousOwnerId? }` → `{ user, token }`；邮箱已注册 409 |
| POST | `/api/auth/login` | `{ email, password, anonymousOwnerId? }` → `{ user, token }`；凭据错误统一 401「邮箱或密码不正确」 |
| POST | `/api/auth/logout` | Bearer；注销当前会话，幂等 204 |
| GET | `/api/auth/me` | Bearer；→ `{ user }`，未登录 401 |
| POST | `/api/auth/bind-anonymous` | Bearer；`{ anonymousOwnerId }` → 迁移该匿名 owner 的咨询记录 / 分享快照 / 匿名用户行到当前账号；幂等 |

校验：email 去空白小写、须含 `@` 与 `.`；密码 8–72 位；`anonymousOwnerId` 须非空字符串。

### 绑定语义（写死）

1. 绑定 = 把 `consultationRecords` / `shareSnapshots` 中 `ownerId === anonymousOwnerId` 的行改写为账号 id；`anonymousUsers` 中对应行删除并记入 `boundAnonymousOwnerIds`
2. 幂等：重复绑定同一匿名 id 直接返回已绑定计数
3. 绑定自己（`anonymousOwnerId === user.id`）或空值拒收
4. 注册 / 登录携带 `anonymousOwnerId` 时等价于先建会话再执行一次绑定
5. 绑定不影响本机匿名 ID 保留（本机数据仍在，云端叙事切到账号）

### 既有路由接入

- `POST /api/share-snapshots`：owner 存在性校验放宽为「匿名用户或正式账号」；两模块共享同一 `share-state.json`，账号存在性经 authStore 查询
- `POST /api/consultations/sync`、`GET /api/consultations*`：保持宽松 owner（现状不变），账号 owner 只是新取值
- `server.js` 挂载 `createAuthRouter()`

### 前端

- `src/core/account.ts`：会话持久化 `yiming-account-session`（`{ token, user: { id, email }, expiresAt }`），读取时过期即清除
- `src/account/authApi.ts`：register / login / logout / me / bindAnonymous；401 时清除本机会话
- owner 解析 `resolveCloudOwnerId()`：有效登录态 → 账号 id；否则匿名 id。records 列表 / 详情、记录 sync、分享创建四处统一切换
- Profile 页账号区：未登录显示注册 / 登录表单（成功即绑定本机匿名 id）；已登录显示邮箱、绑定入口与登出

## 验收

1. 后端 supertest：注册 / 登录 / 登出 / me / 绑定全路径与错误分支（重复注册、错误凭据、坏 token、重复绑定、绑定自己）
2. 前端 vitest：会话读写过期、authApi、owner 解析优先级、Profile 账号区交互
3. 匿名路径回归：未登录时 sync / 分享 / 记录页行为不变
4. `npm test` 全绿

## 风险与对策

| 风险 | 对策 |
| --- | --- |
| 明文密码 / 弱哈希 | scrypt + timingSafeEqual；日志不打密码 |
| 明文 HTTP token 泄漏 | 本刀与现状同级（内网 / 开发部署）；上线 HTTPS 属运维后置 |
| 绑定把匿名数据错绑他人 | 绑定须持有效会话；绑定是单向改写并留痕 `boundAnonymousOwnerIds` |
| 登录后看不到绑定前的云端匿名记录 | 注册 / 登录成功即自动绑定本机匿名 id，随后按账号 owner 拉取 |
