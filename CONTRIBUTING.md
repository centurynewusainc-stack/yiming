# 贡献指南 / Contributing

感谢你参与 AI Destiny OS。项目以“确定性计算、可追溯知识、AI 后置解释、用户隐私优先”为基本原则。

## 开始之前

1. 先阅读 [README](./README.md)、[产品总纲](./yiming-web/docs/superpowers/specs/2026-07-16-ai-destiny-os-product-expectation-v2.md) 与 [安全政策](./SECURITY.md)。
2. 功能讨论和一般缺陷使用 Issue；安全问题必须通过 GitHub 私密漏洞报告。
3. 不提交未获授权的书籍全文、真实用户出生资料、咨询记录、API Key、数据库导出或运行日志。

## 本地开发

```bash
cd yiming-web
npm ci
npm ci --prefix backend
npm run lint
npm test
npm run build
```

如需后端和 DeepSeek，请从示例文件创建本地 `.env`，不要提交真实值。

## Pull Request 要求

- 说明变更目的、用户影响、验证证据与回滚方式；
- 命盘与时间计算必须由确定性代码完成，并补充边界测试；
- AI 输出必须说明结构化输入和知识依据，不能修改用户事实；
- 涉及数据、账号、分享、上传或日志时，说明隐私与迁移影响；
- UI 变更同时检查桌面端、H5/PWA、键盘操作和 reduced motion；
- 不顺带升级大版本依赖或重构无关模块。

English contributions are welcome. Please keep deterministic calculation separate from LLM interpretation, include tests and validation evidence, and never commit secrets or personal user data.
