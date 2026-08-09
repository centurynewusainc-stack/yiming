# 发布就绪清单

## 自动门禁

- GitHub Actions 使用 Node.js 22 与 PostgreSQL 16。
- 知识产物必须可确定性重建，生成后工作区不得出现差异。
- migration、生产配置契约、lint、方法质量、全量测试（含 PostgreSQL 集成）和生产构建必须全部通过。

## 生产配置

- `NODE_ENV=production`
- `DATA_STORE=postgres`，且配置有效 `DATABASE_URL`
- `ALLOWED_ORIGINS` 只列明确 HTTPS 来源，不允许通配符
- TLS 在反向代理终止，`TRUST_PROXY=1`
- 登录 Cookie 使用 `Secure`、`HttpOnly`、`SameSite=Lax`
- 响应包含 nosniff、deny frame、referrer policy 与 HSTS 安全头

服务现在会在生产配置不满足以上数据存储、来源和代理约束时拒绝启动。

## 发布与回滚

1. 备份生产数据库并记录校验值。
2. 在同版本暂存环境执行 migration、试写、读取和删除。
3. 部署后检查 `/api/health`、登录、咨询同步、分享读取和记忆权限路径。
4. S0/S1 立即停止放量；回滚应用版本，但数据库只能使用向后兼容迁移或经核准的恢复流程。
5. 试运行只面向 G4 样本，不开放后置功能。

## 依赖风险口径

`npm audit` 必须在每次发布前重新执行。可在当前主版本内修复的漏洞直接升级并跑全量门禁；需要 Vite/Vitest/PM2 等主版本升级的项单独建兼容性任务，不得使用 `--force` 绕过测试。生产依赖中的 high/critical 必须为 0 才能正式放量。

### 2026-08-05 审计结果

- 后端生产依赖：0 漏洞。
- 前端生产依赖：2 个 high，均来自 `react-router` 的 RSC/SSR 路径公告；当前应用入口只使用客户端 `BrowserRouter`，没有 RSC、Server Action、SSR 或 `ScrollRestoration`，因此 G4 封闭试运行的可达面已被排除。
- 开发依赖仍有 Vitest 2 工具链公告。尝试 Vitest 4 后发现 spy 语义变化会破坏 28 个竞态回归测试，因此已回退，不以牺牲测试有效性换取审计数字。
- npm 当前在 React Router 7.11 与 7.18.2 间给出重叠公告，尚无可直接升级且审计为 0 的兼容版本。每次发布前重新检查；在前端生产依赖 high 清零或完成替代路由器评估前，只允许 G4 封闭样本，不做公开放量。
