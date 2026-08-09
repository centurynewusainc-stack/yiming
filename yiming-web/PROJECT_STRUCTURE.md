# 项目结构

这是一个仅面向浏览器部署的 Web 项目，不包含 Electron 桌面端运行或打包能力。

| 目录 | 用途 |
| --- | --- |
| `src/` | React 前端源码；按页面、咨询流程、术法、知识模块和通用组件划分。八字确定性排盘见 `src/games/bazi/engine/`；正式账号会话见 `src/core/account.ts` 与 `src/account/` |
| `backend/` | Express API、DeepSeek 文本代理、分享快照、咨询记录同步、知识服务与正式账号 |
| `knowledge/` | 可维护的结构化命理知识、书目元数据与检索评测资产 |
| `public/` | 浏览器直接访问的图片、视频和大师配置 |
| `docs/` | 产品规格、技术设计和历史实施计划 |
| `gradio_client/` | 可选的 Python/Gradio 辅助客户端 |

## 开发入口

- 前端：`npm run dev`
- 后端：`cd backend && npm run dev`
- 校验：`npm test`、`npm run build`

环境变量请参考 `backend/env.example`；不要将真实 API 密钥提交到仓库。
