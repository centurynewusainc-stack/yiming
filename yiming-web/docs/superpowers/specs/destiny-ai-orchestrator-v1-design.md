# C4 Destiny AI Orchestrator v1 设计说明

状态：研发完成、候选关闭，待迁移与 Z1 整体验证  
前置：B1 用户人生模型、C2 检索、C3 图谱  
下游：B5 AI 顾问工作台

## 目标

C4 把现有咨询报告的计算、知识、授权记忆和生成过程收敛为一条有预算、有证据、有失败边界的任务管线。首版不是多 Agent 平台，不向用户展示内部角色对话，也不允许任何子步骤写回用户事实。

## 任务协议

前后端共享的语义协议定义在 `src/advisor/orchestratorTypes.ts` 与 `backend/orchestrator/protocol.js`：

- input：任务类型、方法、问题、已构造 Prompt、程序证据、授权记忆引用；
- tool/step：calculate、retrieve、memory、graph、generate、quality；
- evidence：program、knowledge_chunk、knowledge_graph、authorized_memory；
- output：原始生成结果、结构质量结论、步骤轨迹和用量；
- policy：90 秒、最多 2 次生成尝试、48,000 字符输入、4,096 输出 token、成本预检、允许备用模型、禁止修改用户事实；
- audit：只保存请求哈希、证据引用、状态、模型、token、估算成本、延迟、输出哈希和错误码。

## 单流程

1. `calculate` 接收前端已经完成的确定性盘面信号，模型不参与排盘。
2. `retrieve` 遵守 C2 rollout；候选关闭时明确 skipped，失败时 degraded。
3. `memory` 只登记用户已经授权并由前端选择的引用；审计不保存标题或正文。
4. `graph` 最多查询两跳，只消费 reviewed/published 主张。
5. `generate` 调用主模型；失败或结构不合法时最多重试一次，可切换 `ARK_FALLBACK_TEXT_MODEL`。
6. `quality` 检查报告 JSON 必需段、内部 chunk ID 泄漏和“修改用户事实”类违规表述。

客户端仍执行既有方法专用 `parseReportJson` 和 `mergeProgramBasis`。编排结果无效、超时、预算拒绝或服务不可用时，自动回到原有生成链；原有生成也失败时使用确定性本地报告。

## API 与发布门

- `GET /api/orchestrator/status`：策略和服务端候选状态；
- `POST /api/orchestrator/consultation-report`：执行咨询报告任务。

启用需要同时满足静态 `knowledge/evaluations/orchestrator-rollout.json` 的 `candidateEnabled=true` 与服务端 `ORCHESTRATOR_CANDIDATE_ENABLED=1`。当前二者均保持关闭；关闭静态门可保证前端零编排网络请求，关闭服务端门可阻断误调用。

## 数据、迁移与回滚

`010_orchestrator_runs.sql` 新增 run 与 step event 两张表。用户删除后 run 的 owner 置空以保留脱敏运行审计，step 随 run 级联删除。迁移未执行；Z1 需验证约束、索引、并发、数据保留和回滚。

应用回滚只需关闭双重候选门，咨询立即恢复旧链路。数据库回滚依次删除 `orchestrator_step_events`、`orchestrator_runs`。

## 风险与待验证

- 估算成本不是供应商账单，Z1 需用真实 usage 与定价配置校准。
- 当前只实现咨询报告场景；B5 复盘与选项比较必须复用协议，不能另建无审计生成通道。
- 当前不保存 Prompt 或输出正文，问题排查依赖哈希、错误码和可复现 fixture；如未来增加正文日志必须单独完成隐私评审。
- 本阶段未运行测试、构建、lint、类型检查或 migration；验证项已进入 Z1 台账。
