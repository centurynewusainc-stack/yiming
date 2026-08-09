# Z1 最终整体验证执行报告

执行日期：2026-08-05  
结论：自动化与本地工程验证通过；发布仍阻断

## 已通过

- ESLint 通过；TypeScript 与 Vite 生产构建通过。
- Vitest 143 个测试文件、1109 条测试全部通过（包含独立 PostgreSQL 运行时的 4 条专项用例）。
- 方法质量门 46 条通过。
- 14 个 PostgreSQL migration 在全新临时库一次性通过；修复 `window` 保留字后采用 `time_window` 列。
- PostgreSQL 并发写入、E2 社区关闭/隐私/审核、E3 最小管理员权限/同意/制品、E4 双门/本人内容隔离集成测试通过。
- 备份与恢复演练通过：源库与恢复库均为 14 个 migration、51 张 public 表；临时库和备份随后删除。
- 知识构建完成：96 chunks、16 topics、10 book references；图谱为 63 entities、59 relations。
- 检索评测：Recall@3 0.9286、MRR 0.8571、forbidden hit rate 0、baseline recall 0.9286。
- 生产安全配置契约通过；后端依赖审计 0 漏洞。
- 生产包浏览器巡检：首页、新增社区/企业/运营页和三个新基础引擎正常渲染；紫微、占星、人类图生成成功；375px 视口无横向溢出。
- Tailwind 已从运行时 CDN 切换为本地 PostCSS 构建，生产页面只加载自有应用 JS/CSS（Google 字体仍为外部可选资源）。

## 仍阻断发布

1. `react-router-dom@7.18.2` 是当前可用最新版，但 npm 仍报告 RSC Mode CSRF 公告 `GHSA-qwww-vcr4-c8h2`。项目只使用客户端 `BrowserRouter`，没有 RSC/Action 服务端处理面，但按高危依赖门继续阻断发布，等待上游修复或完成替代路由评估。
2. G4 需要 10–20 名真实用户，当前无法由本地自动化替代。
3. 紫微主星、占星 ASC/MC/宫位、人类图闸门仍需双来源人工交叉核验；候选门保持关闭。
4. 支付主体/供应商/税务/退款、社区值班与申诉、企业劳动关系/歧视/数据驻留评审尚未由对应负责人签署；相关功能门保持关闭。
5. 真实部署环境还需执行密钥轮换、告警渠道、RLS 或独立租户 schema/database 和实际 RPO/RTO 演练。

## 清理说明

本次只创建并删除 `yiming_z1_20260805` 与 `yiming_z1_restore_20260805` 两个临时测试库，以及 `/private/tmp` 下的临时备份和健康检查文件；未修改或删除现有业务数据库。
