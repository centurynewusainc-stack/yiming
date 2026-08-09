# 最小 Time Engine v1 设计

状态：研发完成，待 Z1 整体验证  
版本：`time-engine-v1`（消费 `bazi-time-v1`）

## 产品目标

把 B2 的确定性大运/流年与 B1 中用户明确确认、授权的人生对象组合成阶段信号。输出只描述观察、风险验证、机会验证和可撤回动作，不生成“今日必然吉凶”，不替用户作高风险决定。

## 信号协议

- 窗口：`today / 7d / 30d / 90d / year`；v1 阶段页实际先使用 7/30/90 天。
- 类型：`opportunity / risk / observation / action`。
- 生命周期：`active / dismissed / invalidated`，并保留开始、结束、生成、更新时间。
- 证据：`chart / knowledge / life_object`，每条保留引用、版本和用户可读标签。
- 幂等：前端按政策与事实生成 `sourceHash`；服务端按 `owner_id + source_hash` upsert，同政策重算时使已不再出现的旧信号失效。
- 时区：v1 统一沿用 `bazi-time-v1` 的 Asia/Shanghai；未来若支持用户时区必须创建新政策版本。

## 生成规则

1. 当前大运/流年形成 90 天阶段坐标，只作观察，不判断必然吉凶。
2. 大运/流年与本命四支出现冲、害、刑时形成风险验证；合、半合形成机会验证；都要求小范围现实验证。
3. 每次生成一条 7 天可执行动作，强调可完成、可观察、可撤回。
4. 最多消费两条已确认、已授权、未归档且在有效期内的人生对象；目标/决策转为 30 天动作，其他对象作为 90 天背景观察。
5. 单次最多八条，AI 不参与生成。

## 数据与接口

- 迁移：`backend/db/migrations/004_time_engine.sql`
- 协议校验：`backend/services/timeEngine/signalProtocol.js`
- API：`backend/modules/timeEngine.js`
  - `GET /api/time-signals`
  - `PUT /api/time-signals/reconcile`
  - `POST /api/time-signals/:id/dismiss`
- 失效任务：`backend/jobs/timeSignalScheduler.js`；只有显式配置 `TIME_SIGNAL_SCHEDULER=1` 才启用，避免未迁移环境误启动。
- 前端：`src/time/`，路由 `/time`；主导航名“我的阶段”。

## 错过任务补偿与降级

阶段页打开时若本机没有仍有效的信号，会按最新档案即时补算；用户也可手动重算。未登录时保存在本机，登录后 reconcile 到云端。云端不可用时已生成的本机信号仍可查看，不以 AI 或随机数据回填。

## 迁移与回滚

本轮未执行迁移。上线前备份并执行 `004_time_engine.sql`，核对唯一约束、JSON 证据、失效索引和账号级联删除。应用回滚时保留 `time_signals` 表；若确认无须保留且已有可恢复备份，可先停用调度器，再删除表。回滚过程中不得把已忽略信号重新激活。

## 明确后置

主动通知、PWA 授权、免打扰、频率控制、周卡/日卡属于 B4；模型编排与个性化长文属于 C4/B5。本项目仅提供确定性阶段信号与可追溯证据。
