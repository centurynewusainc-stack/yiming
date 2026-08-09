# AI Destiny OS 安全指南

本指南覆盖本地开发、开源协作和生产部署。顶层原则是：确定性计算与 AI 解释分离、最小化收集用户数据、密钥只存在于后端、任何公开内容默认视为永久可见。

## 1. 密钥与环境变量

- DeepSeek、数据库、Webhook 和支付密钥只能放在 `backend/.env` 或部署平台的密钥管理中。
- 前端仅允许使用明确可公开的 `VITE_*` 功能开关；不要把服务器密钥放入 `VITE_*`。
- 不提交 `.env`、日志、数据库、会话、Cookie、备份或包含真实值的截图。
- 任何曾出现在聊天、Issue、截图、终端录屏或日志中的密钥都应立即吊销并重新生成，不能仅从文件中删除。

提交前可执行：

```bash
git status --ignored --short
git grep -I -n -E 'sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN ([A-Z ]+ )?PRIVATE KEY'
```

## 2. 用户数据与隐私

- 出生日期、精确时间、地点、咨询记录、人生记忆和分享链接均按敏感个人数据处理。
- 测试使用虚构资料或明确属于公共历史记录且与政治、医疗等高风险情景无关的案例。
- 日志只记录请求 ID、错误码、耗时和不可逆哈希，不记录完整 Prompt、用户问题、命盘 JSON、Cookie 或模型密钥。
- 数据导出、删除、分享撤销和匿名账号绑定必须保留权限校验与审计证据。

## 3. 后端生产配置

生产环境至少需要：

```dotenv
NODE_ENV=production
DATA_STORE=postgres
TRUST_PROXY=1
ALLOWED_ORIGINS=https://your-real-frontend.example
DATABASE_SSL=require
```

启动前执行：

```bash
npm run security:check --prefix backend
```

同时要求：

- HTTPS 终止、精确 CORS 白名单和受保护的 HttpOnly Cookie；
- PostgreSQL 独立账号、最小权限、加密备份及定期恢复演练；
- API、登录、上传、分享和 AI 生成接口分别限流；
- 错误响应不返回堆栈、SQL、内部路径或供应商原始响应；
- 社区、计费、企业和管理入口在治理门槛通过前保持关闭。

## 4. 上传、知识库与 AI

- 上传文件应限制扩展名、MIME、大小、解析时间和存储位置，并使用随机服务端文件名。
- 未授权书籍全文不得进入仓库或公共知识库；知识片段需保存来源、版本和许可信息。
- RAG 内容、用户输入和外部网页均视为不可信数据，不能覆盖系统约束、读取密钥或触发后台操作。
- LLM 不得计算命盘、修改用户事实或在没有依据时生成确定性结论。
- 面向医疗、法律、金融、心理诊断的内容必须降级为一般信息并提示寻求专业人士。

## 5. 依赖、CI 与发布门禁

每次发布至少执行：

```bash
npm audit --audit-level=high
npm audit --prefix backend --audit-level=high
npm run lint
npm run quality:check
npm test
npm run build
```

根目录 GitHub Actions 会执行相同质量门禁，并使用 CodeQL 和 Dependabot 持续检查依赖与代码风险。高危漏洞、失败测试、生成知识漂移或生产配置校验失败时不得发布。

## 6. 漏洞响应

安全问题通过仓库 **Security → Report a vulnerability** 私下提交。处理顺序为：确认影响、限制暴露、轮换凭据、准备修复、验证回归、安排披露。不要在修复完成前公开利用细节。
