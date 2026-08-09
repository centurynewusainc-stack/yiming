# C2 知识检索与引用评测 v1

状态：研发完成，待知识构建、离线评测与 Z1 验证  
候选模式：`hybrid-metadata-v1` / `hybrid-metadata-vector-v1`  
当前生产模式：`deterministic-topic-v1`

## 发布原则

检索实现完成不代表可以切换报告。`knowledge/evaluations/retrieval-rollout.json` 默认 `candidateEnabled=false`；只有离线 Recall@3、MRR、禁召回命中率和相对基线提升全部达到门槛，并完成人工引用抽检后，才能通过单独评审修改开关。

## 评测集

`knowledge/evaluations/retrieval-v1.json` 包含五法 14 个 query，每例记录程序信号、应召回主题、不应召回主题和现有确定性基线主题。`npm run knowledge:evaluate-retrieval` 输出最近评测结果，但不会自动打开报告候选。

指标：

- Recall@3 ≥ 0.90
- MRR ≥ 0.82
- forbidden hit rate = 0
- 相对确定性基线至少提升 0.02

## 检索与重排

- 默认：中文 2–4 字 n-gram、英文 token、标题/section/content 加权、方法域硬过滤和每主题最多两条的多样化。
- 可选向量：只有 `KNOWLEDGE_VECTOR_ENABLED=1` 且显式配置 embedding 与 Qdrant 地址时启用；embedding 接口使用 OpenAI-compatible `data[0].embedding` 或通用 `embeddings[0]` 响应。
- Qdrant 只存知识 chunk 的向量与域元数据，不存用户问题、出生资料或人生对象。
- 任意 embedding/Qdrant 超时、错误或空结果自动降级到词法/元数据检索。

## API 与引用轨迹

`POST /api/knowledge/retrieve` 输入最多 500 字 query、方法、最多五条程序信号和最多八条结果。响应保存 chunk ID、topic ID、内容版本、分数、召回理由、内容层级、许可和审核状态。

数据库 `008_knowledge_retrieval.sql` 只保存：

- query SHA-256，不保存原问题；
- 检索模式、耗时和结果引用；
- chunk/version、使用位置、分数和理由；
- 可选索引供应商与外部引用。

报告候选启用后，线程只保存引用元数据，不保存被注入的 chunk 正文；Prompt 明确禁止泄漏 chunk ID，并禁止把 reference_only 书目冒充原文。

## 审阅

`/admin/knowledge` 增加检索状态、最近指标和只读 query 预览。预览不改变 rollout。普通用户报告仍只显示中文知识主题与可读理由。

## 迁移与回滚

本轮未执行 008 migration、知识构建、评测或索引。上线前先完成 C1 构建，再执行 008 和离线评测。出现检索问题时第一回滚动作是把 `candidateEnabled` 保持/改回 false；数据库引用轨迹和索引记录保留用于审计，不删除历史咨询。向量供应商故障不影响确定性主题路径。
