# 易明后端服务

这是易明（yiming）的后端 API 服务，主要用于安全地与 DeepSeek 官方 OpenAI 兼容 API 交互，并提供流式文本响应。正式接口统一使用 `/api/deepseek/*`；旧 `/api/gemini/*` 仅为历史客户端保留，并返回 `Deprecation: true`。

DeepSeek V4 当前为纯文本模型，视觉分析和图像生成兼容路径会返回 `501 DEEPSEEK_TEXT_ONLY`。如需恢复图片能力，应单独接入经过评审的视觉/图像供应商。

## ✨ 核心特性

- 🌟 **流式AI响应** - 实时显示占卜分析过程，模拟真实对话
- 🔒 **API密钥安全** - API密钥完全隐藏在后端，前端无法获取
- 🚀 **高性能** - 支持并发请求，稳定可靠
- 📱 **跨平台兼容** - 支持Web和移动端访问
- 🌐 **局域网友好** - 一台服务器，多人共享使用

## 🚀 快速开始

以下命令默认在 `yiming/backend/` 目录中执行；如果你当前位于 `yiming/` 项目根目录，请先运行 `cd backend`。

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
# 复制示例配置文件
cp env.example .env

# 编辑配置文件
nano .env  # 或使用你喜欢的编辑器
```

在 `.env` 文件中设置：
```env
# 必需：你的 DeepSeek API 密钥
DEEPSEEK_API_KEY=你的真实密钥
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_FALLBACK_MODEL=deepseek-v4-pro

# 可选：服务器端口（默认3001）
PORT=3001

# 可选：允许的前端域名
ALLOWED_ORIGINS=http://localhost:5173,http://192.168.1.*
```

### PostgreSQL 可信数据底座（P1）

默认仍使用 JSON 兼容模式。迁移验收后设定 `DATA_STORE=postgres`，可同时切换账号、会话、咨询记录和分享快照；切换前后都不要删除 `backend/data/*.json`，它们是回滚源和迁移备份。

```env
DATABASE_URL=postgres://yiming:change-me@127.0.0.1:5432/yiming
DATA_STORE=postgres
# 托管数据库通常需要：DATABASE_SSL=require
```

首次部署按以下顺序执行：

```bash
npm run db:migrate
npm run db:import-json
npm test
```

- `db:migrate` 可重复运行，只执行尚未记录的 SQL migration。
- `db:import-json` 可重复运行；对同一咨询记录不会以较旧版本覆盖较新版本，也不会把已解锁记录回退为锁定状态。
- 可用 `LEGACY_SHARE_STATE_FILE` 与 `LEGACY_AUTH_STATE_FILE` 指向备份文件进行导入验证。
- 前端登录使用 `HttpOnly` 的 `yiming_session` Cookie；浏览器本地只保存公开用户资料与到期时间，不保存可复用 Bearer token。
- 已登录用户可使用 `GET /api/account/export` 导出自己的数据，`DELETE /api/account` 删除账号及其私有数据；出生档案和用户确认的记忆事件分别由 `/api/birth-profile`、`/api/memory-events` 管理，并记录最小审计事件。

### 备份与恢复演练

```bash
DATABASE_URL=postgres://... npm run db:backup -- /absolute/path/yiming.backup
# 仅对隔离恢复库执行；显式确认后会清理目标库原有对象
CONFIRM_DATABASE_RESTORE=yes DATABASE_URL=postgres://... npm run db:restore -- /absolute/path/yiming.backup
# 双实例并发验收（使用独立测试库）
POSTGRES_TEST_URL=postgres://... npm test -- backend/db/postgres.concurrent.integration.test.js
```

### 3. 启动服务

```bash
# 方式一：使用启动脚本（推荐）
chmod +x start.sh
./start.sh

# 方式二：直接启动
npm start

# 方式三：开发模式（自动重启）
npm run dev
```

### 4. 验证服务

打开浏览器访问：`http://localhost:3001/api/health`

如果看到以下响应，说明服务启动成功：
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T...",
  "apiConfigured": true,
  "version": "1.0.0"
}
```

## 🚀 PM2 进程管理

本项目支持使用 PM2 进行进程管理，提供更稳定的生产环境部署和开发环境管理。

### PM2 安装与配置

PM2 已经作为开发依赖包含在项目中，无需额外安装。

### 环境配置文件

项目包含两个独立的PM2配置文件：

- `ecosystem.dev.config.js` - 开发环境配置（单实例，支持热重载）
- `ecosystem.prod.config.js` - 生产环境配置（4实例集群模式）

### PM2 命令参考

#### 🔧 基本操作

```bash
# 启动开发环境（单实例，支持文件监听）
npm run pm2:dev

# 启动生产环境（4实例集群模式）
npm run pm2:prod

# 查看所有进程状态
npx pm2 list

# 查看实时日志
npm run pm2:logs

# 实时监控面板
npm run pm2:monit
```

#### ⏹️ 停止服务

```bash
# 停止开发环境
npm run pm2:stop:dev

# 停止生产环境
npm run pm2:stop:prod

# 停止所有PM2进程
npx pm2 stop all
```

#### 🔄 重启服务

```bash
# 重启开发环境
npm run pm2:restart:dev

# 重启生产环境
npm run pm2:restart:prod

# 重启所有进程
npx pm2 restart all
```

#### 🗑️ 删除进程

```bash
# 删除开发环境进程
npm run pm2:delete:dev

# 删除生产环境进程
npm run pm2:delete:prod

# 删除所有进程
npx pm2 delete all

# 完全清理PM2（包括守护进程）
npx pm2 kill
```

#### 📊 监控与日志

```bash
# 查看进程详细信息
npx pm2 show yiming-dev
npx pm2 show yiming-prod

# 查看实时日志（带行数限制）
npx pm2 logs --lines 50

# 查看错误日志
npx pm2 logs --err

# 清空日志
npx pm2 flush

# 保存当前进程列表
npx pm2 save

# 开机自启动（需要管理员权限）
npx pm2 startup
```

### 环境配置对比

| 配置项 | 开发环境 | 生产环境 |
|--------|----------|----------|
| 实例数 | 1个 | 4个（集群） |
| 执行模式 | fork | cluster |
| 文件监听 | ✅ 启用 | ❌ 禁用 |
| 端口 | 3001 | 3001 |
| 内存限制 | 200MB | 500MB |
| 日志文件 | dev-*.log | prod-*.log |
| 自动重启 | ✅ | ✅ 高级配置 |

### 并发能力

#### 开发环境（1个实例）
- **AI请求并发**: 20-50个
- **轻量请求并发**: 1000-3000/秒
- **内存使用**: 50-200MB
- **适用场景**: 开发调试、小规模测试

#### 生产环境（4个实例集群）
- **AI请求并发**: 80-200个（4倍提升）
- **轻量请求并发**: 4000-12000/秒（4倍提升）
- **内存使用**: 200-800MB
- **适用场景**: 生产部署、高并发访问

### 日志文件位置

PM2 会在 `logs/` 目录下创建以下日志文件：

```
logs/
├── dev-err.log        # 开发环境错误日志
├── dev-out.log        # 开发环境输出日志（包含访问日志）
├── dev-combined.log   # 开发环境合并日志
├── prod-err.log       # 生产环境错误日志
├── prod-out.log       # 生产环境输出日志
└── prod-combined.log  # 生产环境合并日志
```

### 访问日志格式

应用会记录详细的访问日志，格式如下：

```
[2025-06-25 16:15:45 CST] GET  /api/health     - 192.168.1.100   - Win10 Chrome/137
[2025-06-25 16:15:52 CST] POST /api/deepseek/stream - 10.10.9.123  - Win10 Chrome/137
```

### 故障排除

#### 端口占用错误 (EADDRINUSE)
```bash
# 检查端口占用
netstat -ano | findstr :3001

# 强制停止所有Node进程（谨慎使用）
taskkill /f /im node.exe

# 重新启动
npx pm2 kill
npm run pm2:dev
```

#### 进程启动失败
```bash
# 查看详细错误信息
npx pm2 logs --err --lines 20

# 检查配置文件语法
node -c ecosystem.dev.config.js
node -c ecosystem.prod.config.js
```

#### 内存泄漏监控
```bash
# 启用内存监控
npx pm2 monit

# 查看内存使用趋势
npx pm2 list
```

### 推荐使用方式

1. **开发阶段**: 使用 `npm run pm2:dev` 启动单实例，便于调试
2. **测试阶段**: 使用 `npm run pm2:prod` 测试集群模式性能
3. **生产部署**: 使用 `npm run pm2:prod` 获得最佳并发性能
4. **日志监控**: 定期查看 `npm run pm2:logs` 了解系统状态

## 📡 API 端点

### 核心端点

| 端点 | 方法 | 描述 | 特色 |
|------|------|------|------|
| `/api/health` | GET | 健康检查 | 验证服务状态 |
| `/api/deepseek/stream` | POST | **🌟 流式文本生成** | **推荐使用** |
| `/api/deepseek/generate` | POST | 标准文本生成 | 备用方案 |
| `/api/deepseek/vision` | POST | 图像分析 | 手相等 |
| `/api/deepseek/vision-stream` | POST | 流式图像分析 | 手相流式 |
| `/api/validate` | GET | API密钥验证 | 测试配置 |

### 账号与数据端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/auth/register` | POST | 邮箱+密码注册；可携带 `anonymousOwnerId` 自动绑定匿名数据 |
| `/api/auth/login` | POST | 邮箱+密码登录；返回 Bearer token（30 天） |
| `/api/auth/logout` | POST | 注销当前会话（幂等） |
| `/api/auth/me` | GET | 当前账号信息（Bearer） |
| `/api/auth/bind-anonymous` | POST | 把匿名 owner 的咨询记录/分享快照迁移到账号（幂等） |
| `/api/anonymous-users` | POST | 创建匿名用户 |
| `/api/share-snapshots` | POST | 创建分享快照（owner 可为匿名用户或正式账号） |
| `/api/consultations/sync` | POST | 咨询记录同步（按 ownerId 隔离） |
| `/api/consultations` | GET | 咨询记录列表（`?ownerId=`） |

账号数据持久化在 `data/auth-state.json`（可用 `AUTH_STATE_FILE` 覆盖）；密码使用 scrypt 哈希，不落明文。

### 🌟 流式API使用示例

**六爻占卜流式分析：**
```javascript
// 调用流式API
fetch('http://localhost:3001/api/deepseek/stream', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    contents: [
      {
        parts: [{ text: "请分析这个六爻卦象..." }]
      }
    ]
  })
})
.then(response => {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  function readStream() {
    return reader.read().then(({ done, value }) => {
      if (done) return;
      
      const chunk = decoder.decode(value);
      // 处理服务器发送的事件
      const lines = chunk.split('\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6));
          if (data.text) {
            // 实时更新UI显示
            updateDivinationText(data.text);
          }
        }
      }
      
      return readStream();
    });
  }
  
  return readStream();
});
```

## 🔧 配置说明

### 环境变量

| 变量 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `DEEPSEEK_API_KEY` | ✅ | - | DeepSeek API密钥 |
| `PORT` | ❌ | 3001 | 服务器端口 |
| `NODE_ENV` | ❌ | development | 运行环境 |
| `ALLOWED_ORIGINS` | ❌ | localhost:5173 | 允许的前端域名 |
| `MAX_REQUESTS_PER_MINUTE` | ❌ | 60 | API调用频率限制 |
| `MAX_FILE_SIZE` | ❌ | 10485760 | 文件上传大小限制 |

### CORS配置

后端默认允许以下域名访问：
- `http://localhost:5173` - 本地开发
- `http://127.0.0.1:5173` - 本地回环
- `http://192.168.1.*` - 局域网通配符

如需修改，请编辑 `ALLOWED_ORIGINS` 环境变量。

## 🌐 局域网部署

### 1. 获取服务器IP地址

```bash
# Linux/macOS
ip addr show | grep inet | grep -v 127.0.0.1

# Windows
ipconfig | findstr "IPv4"
```

### 2. 启动后端服务

```bash
PORT=3001 npm start
```

### 3. 部署前端

```bash
# 构建前端
cd ..
npm run build

# 使用简单HTTP服务器托管
npx serve dist -p 3000

# 或使用Python
python3 -m http.server 3000 -d dist
```

### 4. 访问方式

- **后端API**: `http://192.168.1.100:3001`
- **前端界面**: `http://192.168.1.100:3000`

局域网内其他设备可以通过这些地址访问占卜系统。

## 🔒 安全特性

### API密钥保护
- ✅ API密钥完全存储在服务器端
- ✅ 前端代码中不包含任何敏感信息
- ✅ 所有DeepSeek API调用通过后端代理

### 访问控制
- ✅ CORS配置限制访问来源
- ✅ 请求频率限制防止滥用
- ✅ 文件上传大小限制

### 错误处理
- ✅ 详细的错误日志记录
- ✅ 优雅的错误响应
- ✅ 自动重试机制

## 📊 性能监控

### 日志信息
服务器会输出详细的请求日志：
```
[2024-01-15T10:30:15.123Z] POST /api/deepseek/stream - 192.168.1.105
正在建立流式连接: deepseek-v4-flash
流式响应完成，原因: STOP
```

### 健康检查
定期访问 `/api/health` 端点监控服务状态：
```bash
curl http://localhost:3001/api/health
```

## 🚨 故障排除

### 常见问题

**1. API密钥错误**
```
❌ DEEPSEEK_API_KEY 未配置或不可用
```
解决：检查 `.env` 文件中的API密钥格式。

**2. CORS错误**
```
Access to fetch at 'http://...' from origin 'http://...' has been blocked by CORS policy
```
解决：在 `ALLOWED_ORIGINS` 中添加前端域名。

**3. 流式连接失败**
```
流式API调用失败: Error: timeout of 60000ms exceeded
```
解决：检查网络连接和DeepSeek API状态。

### 调试模式

启用详细日志：
```bash
LOG_LEVEL=debug npm start
```

## 📋 开发说明

### 目录结构
```
backend/
├── server.js              # 主服务器文件
├── package.json           # 依赖配置
├── env.example            # 环境变量示例
├── start.sh               # 启动脚本
├── frontend-integration.js # 前端集成示例
└── README.md              # 本文档
```

### 开发依赖
```bash
npm install -D nodemon
npm run dev  # 自动重启服务器
```

### API测试
```bash
# 测试健康检查
curl http://localhost:3001/api/health

# 测试标准API
curl -X POST http://localhost:3001/api/deepseek/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt":"测试消息","maxTokens":256}'

# 测试流式API（需要支持SSE的客户端）
curl -N http://localhost:3001/api/deepseek/stream \
  -H "Content-Type: application/json" \
  -d '{"prompt":"测试流式消息","maxTokens":256}'
```

## 🎯 前端集成

参考 `frontend-integration.js` 文件中的示例代码，将现有的直接DeepSeek API调用替换为后端调用。

主要修改点：
1. 将API调用地址改为后端地址
2. 移除前端API密钥配置
3. 使用流式API实现实时响应效果

## 📞 技术支持

如遇到问题，请检查：

1. **API密钥配置** - 确保 `.env` 文件正确设置
2. **网络连接** - 确保能访问DeepSeek API
3. **端口占用** - 确保3001端口未被其他程序占用
4. **防火墙设置** - 确保局域网设备能访问服务器

---

**愿古代智慧与现代科技的结合，为您和您的用户指引人生方向！** 🌟 
