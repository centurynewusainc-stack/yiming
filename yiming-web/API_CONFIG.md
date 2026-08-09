# DeepSeek API 配置指南

AI Destiny OS 通过后端代理调用 DeepSeek 的 OpenAI-compatible 文本 API。浏览器不应直接持有模型密钥。

## 本地配置

```bash
cd backend
cp env.example .env
```

编辑 `backend/.env`：

```dotenv
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_FALLBACK_MODEL=deepseek-v4-pro
```

启动后端：

```bash
npm install
npm run dev
```

前端默认访问 `http://127.0.0.1:3001`。如需修改，可在应用设置中更改后端服务器地址；不要在浏览器中保存 DeepSeek Key。

## 安全要求

- 不提交 `backend/.env`。
- 不把密钥写进 `src/`、`.env.example`、README、截图、日志或测试 fixture。
- 生产环境使用部署平台的 Secret 管理能力。
- 如果密钥曾出现在聊天、终端输出或提交历史中，应立即轮换。
- 生产环境必须配置 HTTPS、精确的 `ALLOWED_ORIGINS`、速率限制和受保护会话。

## 能力边界

- 当前 DeepSeek 接入用于文本解释与结构化报告。
- 命盘由确定性程序计算，不能交给模型重算。
- DeepSeek 文本模型不支持手相图片识别；图片分析需要另行接入经过审核的视觉模型。
- 没有 API Key 时，确定性命理计算和静态页面仍可运行，但 AI 报告与对话不可用。

## 健康检查

后端启动后访问：

```bash
curl http://127.0.0.1:3001/api/health
curl http://127.0.0.1:3001/api/validate
```

不要把健康检查响应中的环境信息直接发布到公开 Issue。
