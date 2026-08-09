# Destiny Knowledge v2 设计

状态：研发完成，待知识构建与 Z1 整体验证  
政策版本：`destiny-knowledge-v2`

## 目标

把现有“主题 Markdown + Prompt 注入”升级为可治理的书目、版本、篇章、段落、主题与构建目录，同时严格区分经典原文、译文、项目现代解释和冲突观点。

## 当前知识事实

- 当前共有五个域、16 个主题、旧产物 96 个 section chunk。
- 现有主题均为 `modern-explanation` 项目综合解释，许可为 `proprietary-project-synthesis`，不是经典原文或译文。
- 十部经典引用目前只有书名，没有已核定版本、篇章定位或可证明的数字文本授权；目录因此统一标为 `reference_only / unverified / ingestAllowed=false`。
- 在具体版本、许可与定位审核完成前，产品只能展示“参考书目”，不能声称引用了某段原文。

## 数据分层

- book：作品级书目与别名、适用域、作品状态。
- edition：具体版本、出版信息、来源 URI、许可、是否允许采集。
- chapter：版本内篇章与稳定 locator。
- passage：原文、译文、现代解释、适用边界、冲突备注、内容哈希和审核状态。
- topic：面向产品的解释主题、版本、层级、许可、审核状态与源文件。
- topic_source：主题与书目/版本/段落的关系，区分 reference、quotation、translation、interpretation、conflict。

数据库模型位于 `backend/db/migrations/007_knowledge_catalog.sql`。本期目录仍由仓库文件作为发布源，数据库用于后续治理与运营接入，不在未验证时自动导入。

## 构建协议

`scripts/build-knowledge-chunks.mjs` 生成：

- `knowledge-chunks.json`：内容哈希、层级、许可、审核和书目目录引用。
- `knowledge-topics.json`：稳定 topic ID、版本、摘要、适用边界与来源路径。
- `knowledge-catalog.json`：书目、版本、主题和 passage 元数据。
- `knowledge-build-manifest.json`：build ID、上次 build、added/changed/removed/unchanged、失效引用和向量化阻断项。

build ID 与所有产物由内容确定，不写真实构建时间。变更或删除的旧 chunk 会进入 `invalidatedRefs`，供 C2 与历史报告处理失效引用。

## 审阅和发布

- 后端：`backend/modules/knowledgeCatalog.js`，仅返回知识元数据与内容，不提供写接口。
- 页面：`/admin/knowledge`，生产环境要求 `KNOWLEDGE_ADMIN_EMAILS` 白名单。
- 页面只读；发布必须修改源文件、完成人工评审、执行知识构建并通过最终门禁。
- manifest 中 `vectorizationEligible=false`，直至版本/定位、授权和 C2 检索评测门槛全部完成。

## 迁移与回滚

本轮未执行 007 migration，也未运行知识构建。上线前先备份，执行 migration 后只导入通过审核的目录记录。应用回滚时保留目录表；若目录导入失败，可回滚应用并继续读取仓库生成产物。禁止通过删除表来“修复”引用问题；应发布新构建并使错误引用失效。

## C1 完成边界

C1 完成的是治理模型、增量构建和只读审阅。具体原典数字化、检索质量评测、embedding/rerank 属于 C2；图关系属于 C3。没有授权和定位的书目不能因进入 catalog 而升级为原文证据。
