# AI Destiny OS 开源发布检查清单

本文件用于把“代码可以公开”与“项目已经安全、合法、可维护地开源”区分开来。完成勾选前不要把本地目录直接推送到公开仓库。

## 发布阻断项

- [ ] **确认开源许可证**：MIT、Apache-2.0、GPL-3.0 等授权范围不同。当前根目录没有 `LICENSE`，后端 `package.json` 的历史 `MIT` 字段不能替代根许可证。
- [ ] **轮换曾在聊天、终端、截图或历史提交中出现过的 API Key**，即使当前 `.env` 已被忽略。
- [ ] **建立真正的 Git 仓库并检查提交范围**；当前工作目录尚不是 Git 仓库。
- [ ] **确认图片、字体、书籍、知识段落和设计素材的版权或授权来源**。
- [ ] **删除或排除真实用户数据、数据库备份、日志、咨询记录和分享快照**。
- [ ] **执行完整质量门禁**：Lint、测试、生产构建、安全配置检查和浏览器冒烟。

## 敏感信息

- [x] `backend/.env` 已由 `backend/.gitignore` 排除。
- [x] 后端运行日志与 `backend/data/*.json` 已由忽略规则排除。
- [ ] 使用提交前扫描检查 API Key、数据库 URL、Cookie Secret、Webhook Secret 和私钥。
- [ ] 确认 `env.example` 仅包含示例值。
- [ ] 确认公开截图不包含姓名、精确出生地点、账号、咨询隐私或浏览器通知。

建议在首次提交前执行：

```bash
rg -n --hidden \
  --glob '!node_modules/**' \
  --glob '!backend/node_modules/**' \
  --glob '!.env' \
  --glob '!backend/.env' \
  '(sk-[A-Za-z0-9]{12,}|postgres://[^ ]+:[^ ]+@|BEGIN (RSA |OPENSSH )?PRIVATE KEY)'
```

## 图片与仓库体积

- [x] README 展示图已生成 1280×720 压缩副本，位于 `docs/assets/screenshots/`。
- [ ] 决定是否保留 `public/references/secondary-pages/` 中约 19 MB 的未压缩参考图；它们当前不是运行时依赖。
- [ ] 若需保留大型源文件，评估 Git LFS 或独立设计资源仓库。
- [ ] 确认所有生成式图片允许公开分发，并在需要时补充来源说明。

## 文档与社区

- [x] 中文主 README。
- [x] 英文 README。
- [x] 本地部署、DeepSeek 和 PostgreSQL 示例不包含真实密钥。
- [ ] 添加 `CONTRIBUTING.md`、行为准则和 Issue/PR 模板。
- [ ] 添加正式安全漏洞报告渠道，例如 GitHub Private Vulnerability Reporting。
- [ ] 指定维护者、版本策略、发布节奏和支持边界。

## 发布验证

```bash
npm run lint
npm test
npm run build

cd backend
npm test
npm run security:check
```

还应人工验证：

- 首页、命盘、流年、职业、情感、命运咨询和咨询档案；
- 390px 移动端与 16:9 桌面端；
- 无 DeepSeek Key、DeepSeek 失败和 PostgreSQL 不可用时的降级；
- 注册、登录、注销、匿名绑定、数据导出和删除；
- 分享预览、撤销、过期和隐私字段清理。
