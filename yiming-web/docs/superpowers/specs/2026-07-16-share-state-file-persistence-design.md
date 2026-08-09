# 分享状态内存 + 文件落盘 v1 设计说明

**目标**

让 `yiming/` 当前的匿名用户与分享快照从“仅内存态”升级为“内存读写 + 文件落盘”，保证服务重启后分享链接仍可打开，匿名用户 ID 也不会立即失效。

**定位**

- 面向对象：当前阶段产品原型和测试环境。
- 单一任务：让分享快照具备最小可持续性，而不引入正式数据库。
- 边界：不做完整咨询记录持久化，不做正式账号系统，不做 SQLite。

## 路线选择

### 路线 A：只内存

- 优点：最轻。
- 缺点：后端一重启，分享链接就失效。

### 路线 B：SQLite

- 优点：长期更稳。
- 缺点：第一阶段过重。

### 路线 C：内存 + 文件落盘

- 优点：实现简单、成本低、重启后仍可恢复。
- 缺点：不适合高并发和复杂数据演进。

**推荐路线：C**

## 设计方案

### 1. 存储模式

保留当前运行时的：

- `anonymousUsers: Map`
- `shareSnapshots: Map`

但增加一层持久化文件：

```text
backend/data/share-state.json
```

运行时流程：

1. 启动时从 JSON 文件读入
2. 恢复到内存 Map
3. 请求仍优先走内存
4. 每次变更后写回 JSON 文件

### 2. 文件存储内容

只持久化：

- `AnonymousUser`
- `ShareSnapshot`

不持久化：

- 完整咨询 thread
- 追问历史
- 完整报告
- 图片原始信息

### 3. 后端模块拆分

建议新增：

```text
backend/modules/shareStore.js
```

职责：

- 读取本地 JSON
- 写入本地 JSON
- 初始化内存状态
- 对匿名用户和分享快照做最小 CRUD

### 4. `shareStore.js` 责任边界

建议暴露：

```ts
loadShareState()
saveShareState()
listAnonymousUsers()
listShareSnapshots()
createAnonymousUserRecord()
getAnonymousUserRecord()
createShareSnapshotRecord()
getShareSnapshotRecord()
```

路由层只负责：

- 参数校验
- HTTP 状态码
- 调用 store

### 5. 文件格式

建议 `share-state.json` 大致结构：

```json
{
  "anonymousUsers": [
    {
      "id": "anon_xxx",
      "createdAt": 1720000000000,
      "lastActiveAt": 1720000000000
    }
  ],
  "shareSnapshots": [
    {
      "id": "snapshot_xxx",
      "ownerId": "anon_xxx",
      "threadId": "thread_xxx",
      "title": "一份感情关系咨询摘要",
      "methodLabel": "六爻占问",
      "conclusion": "当前仍有牵连，但不宜急推关系。",
      "basisSignals": ["世爻受制", "应爻不稳"],
      "translation": "短期不适合直接摊牌。",
      "action": "先稳定情绪。",
      "timeline": "七天内先观察。",
      "posterHook": "先稳住节奏，再看真实反馈",
      "createdAt": 1720000000000,
      "expiresAt": null
    }
  ]
}
```

### 6. 启动恢复逻辑

后端启动时：

- 如果文件不存在，初始化空状态
- 如果文件存在且能解析，恢复内存 Map
- 如果文件损坏，记录错误并回到空状态

这样即使文件损坏，也不应该直接把服务启动打崩。

### 7. 写回策略

第一阶段可直接在每次写操作后同步写回文件。

例如：

- 创建匿名用户后写回
- 创建分享快照后写回

不做：

- 批量缓冲
- 写队列优化

因为这个阶段数据量很小。

### 8. 公共分享页兜底

既然我们已经决定继续保留前端 `PublicSharePage`，那后端 `/share/:snapshotId` 兜底页建议升级成：

- 返回最小 HTML shell
- 至少包含：
  - `#share-root`
  - `data-snapshot-id`
  - 一段用于加载快照的基础脚本或可靠的前端接管入口

目标是：

- 没有 SPA history fallback 的环境里
- 用户直接打开 `/share/:snapshotId`
- 仍然能看到分享内容

### 9. 前端行为变化

这一步前端只做最小调整：

- 继续使用匿名 ID
- 分享按钮继续创建快照
- 公开页继续走 `PublicSharePage`
- 如果后端返回失败，要给用户明确错误提示，而不是只 `console.error`

### 10. 错误处理

必须覆盖：

- 匿名用户创建失败
- 分享快照创建失败
- 分享快照读取失败
- 存储文件损坏或读写失败

错误处理要求：

- 服务端不应崩溃
- 客户端要给用户可见提示

### 11. 非目标

本阶段不做：

- SQLite
- 正式登录
- 账号绑定
- 完整咨询记录同步
- 后端真正的 HTML 模板渲染系统

## 风险与处理

### 风险 1：文件损坏导致数据丢失

处理：

- 读文件失败时回退到空状态
- 打日志
- 不让服务崩

### 风险 2：前后端对快照结构理解不一致

处理：

- 后端统一 sanitize
- 前端 `ShareSnapshotRecord` 类型只保留公开字段

### 风险 3：公开链接仍依赖特定部署配置

处理：

- 保留后端 `/share/:snapshotId` 兜底入口
- 让它成为真实可打开落点，而不只是空壳

## 成功标准

- 后端重启后，已创建的分享链接仍可打开
- 已有匿名用户 ID 重启后仍能继续工作
- 分享数据保持脱敏
- 分享链接在没有 SPA fallback 的环境里也可打开
- lint / build / test 全通过
