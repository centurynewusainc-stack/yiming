# AI Destiny OS 开源发布检查清单

本清单记录 2026-08-09 的公开发布收口结果，用于区分“代码已存在”与“仓库可以安全公开”。后续发布仍应重新执行，而不是把本次结果当作永久保证。

## 发布阻断项

- [x] 根目录使用正式 [MIT License](../LICENSE)。
- [x] 曾暴露的 DeepSeek API Key 已撤销并创建新的本地密钥；新密钥只存在于被忽略的 `backend/.env`，权限为 `600`。
- [x] Git 仓库、远端、默认分支与提交范围已核对。
- [x] 当前工作树及全部现有 Git 提交已扫描常见 API Key、PAT、云凭据和私钥格式，未发现需清洗的历史秘密。
- [x] 运行日志、依赖缓存、构建产物、运行时 JSON、`.env` 和系统文件已通过根 `.gitignore` 排除；误提交的生成文件已删除。
- [x] 视觉资产、第三方字体和知识贡献边界已记录在 [ASSETS.md](../ASSETS.md)。
- [x] Lint、测试、生产构建、安全配置检查、依赖审计以及桌面/移动端浏览器冒烟已完成。

## 本次验证结果

- 前端和后端 `npm audit --audit-level=high`：0 个已知漏洞；
- ESLint：通过；
- 产品质量门禁：46/46 通过；
- Vitest：168 个测试文件通过、2 个 PostgreSQL 集成测试文件在本地环境跳过；1180 个测试通过、4 个跳过；
- Vite 生产构建：通过；
- 知识构建：104 个片段、19 个主题，生成结果无未提交漂移；
- 后端安全配置检查：通过；
- DeepSeek 新密钥实际请求：接口和模型调用均返回 HTTP 200；
- 浏览器冒烟：首页、命盘、流年、职业、情感、命运咨询、咨询档案、个人档案在桌面端和 390px 移动端可访问，无横向溢出和控制台错误。

> PostgreSQL 集成测试由根目录 GitHub Actions 中的 PostgreSQL 服务执行；本地跳过不等于删除测试。

## 图片与仓库体积

- [x] README 使用 `docs/assets/screenshots/` 中的 1280×720 压缩预览图。
- [x] `public/references/secondary-pages/` 约 19 MB 的参考图按维护者意图保留，用于后续视觉对照，不是运行时依赖。
- [x] 当前仓库约 52 MB，无需为本次发布引入 Git LFS。
- [x] 后续新增视觉或知识资产必须在 Pull Request 中写明来源与授权状态。

## 社区与安全

- [x] 中文主 README 与英文 README；
- [x] `CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`；
- [x] Issue 表单、Pull Request 模板、Dependabot、CodeQL 和质量 CI；
- [x] GitHub Private Vulnerability Reporting 已在仓库设置中启用；
- [x] 远端 Pull Request 的 Quality Gate 与 CodeQL 全部通过；
- [x] 仓库已由 Private 切换为 Public，并复核 README、About、Topics 与安全入口。

公开后同时启用了 Dependency Graph、Dependabot 漏洞与恶意包提醒、自动及分组安全更新、Secret Protection 和 Push Protection。

## 后续发布命令

从仓库根目录执行：

```bash
cd yiming-web
npm ci
npm run lint
npm run quality:check
npm test
npm run build
npm audit --audit-level=high

cd backend
npm ci
npm run db:migrate
npm run security:check
npm test
npm audit --audit-level=high
```

还应人工验证：无 DeepSeek Key、DeepSeek 请求失败和 PostgreSQL 不可用时的降级；注册、登录、注销、匿名绑定、数据导出与删除；分享预览、撤销、过期和隐私字段清理。
