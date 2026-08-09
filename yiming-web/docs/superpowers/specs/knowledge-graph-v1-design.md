# C3 Knowledge Graph v1 设计说明

状态：研发完成，待知识构建、迁移与 Z1 整体验证  
上游：C1 Destiny Knowledge v2、C2 检索与引用评测  
下游：C4 Destiny AI Orchestrator

## 目标与边界

C3 用一个小型、可审计、只消费已审核知识的图谱表达“方法—主题—程序信号”之间的关系。图谱提供证据，不输出命理结论；确定性命盘结果仍由方法引擎生成，LLM 不得直接发布实体、关系或主张。

首版继续使用 PostgreSQL 和确定性 JSON 构建产物，不引入独立图数据库。只有关系规模超过 100,000 条，或受控两跳查询的 p95 延迟无法由现有索引满足时，才重新评估专用图数据库。

## 数据协议

图谱协议位于 `knowledge/graph/schema/v1.json`，包含：

- `entity`：`method`、`topic`、`program_signal` 三类实体；
- `relation`：`HAS_TOPIC`、`EXPLAINED_BY`、`RELATED_TO`，均带方向、版本和审核状态；
- `claim`：对关系的安全边界解释，不承担最终结论；
- `source`：指向已审核主题，记录内容版本和来源权重；
- `status`：草稿、已审核、已发布、已否决、已撤回；查询只暴露已审核或已发布内容；
- `conflictGroup`：允许并列保存冲突观点，不以单一主张覆盖另一主张。

`knowledge/graph/seeds/topic-signal-map.json` 是首版人工种子：覆盖五个方法域的 16 个已审核主题，只建立安全、有限的主题与程序信号映射。

## 构建与存储

`scripts/knowledge/build-knowledge-graph.mjs` 以 schema、种子和 C1 主题目录为输入，生成稳定 ID、内容哈希、实体、关系、主张、来源和构建摘要。相同输入应产生相同图谱内容，不调用模型，不自动发布未审核内容。

`009_knowledge_graph.sql` 保存来源、实体、主张、关系和构建记录，并通过外键、枚举约束及索引支持审核、版本、冲突和两跳查询。回滚顺序为关系、主张、实体、来源、构建记录；正式执行前必须在 Z1 的临时数据库验证备份与回滚。

## 查询协议

后端提供：

- `GET /api/knowledge/graph/status`：返回 schema、构建状态、规模和安全约束；
- `POST /api/knowledge/graph/query`：按关键词、方法、起始实体和最大深度查询；深度硬限制为 2。

查询结果分离返回 entities、relations、claims、sources，并明确携带 `conclusionOutputAllowed=false` 与 `llmMayPublish=false`。当尚未执行构建脚本时，服务从同一份审核种子生成等价只读图，避免将“没有构建产物”误判成“允许空证据推理”。

## 审阅界面

`/admin/knowledge/graph` 复用 C1 审阅权限，只提供查询与审阅，不提供写入或发布动作。页面显示节点、关系、主张、来源权重、冲突组和安全边界，便于在 C4 接入前人工抽查证据链。

## 隐私、风险与回滚

- 图谱只包含知识与程序信号，不存用户问题、出生资料、人生对象或报告正文。
- C4 只能把图查询结果作为证据输入，不能把主张直接改写成用户事实。
- 生成文件缺失或非法时，查询降级到审核种子；图查询失败时，下游必须继续使用确定性计算与 C2 的关闭态策略。
- 删除图谱产物、关闭图查询调用即可回滚应用层；数据库回滚在 Z1 验证后执行。

## 待验证

本阶段遵循“完整研发后统一测试”，未运行构建、测试、lint、类型检查或 migration。全部验证项已登记到 `docs/superpowers/validation/final-verification-backlog.md`。
