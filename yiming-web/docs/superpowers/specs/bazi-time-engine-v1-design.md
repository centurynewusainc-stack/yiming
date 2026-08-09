# 八字大运流年确定性引擎 v1 设计

状态：研发完成，待独立交叉核对与 Z1 整体验证  
政策版本：`bazi-time-v1`

## 目标

由程序输出顺逆排、起运、公历交运时间、童限、十步大运、流年和按需流月；当前上海民用时可即时输出流年、流月、流日、流时。LLM 只解释结构化结果，不能计算或修改干支。

## 固定政策

- 时区 Asia/Shanghai，不使用真太阳时。
- `lunar-javascript`，八字与起运均固定 `sect=1`；晚子时 23:00 换日。
- 年以立春换界、月以节气换界、年龄使用虚岁。
- 起运保留年/月/日/时偏移与公历交运时间；任何政策变化必须创建新版本。

## 协议分层

- `BaziTimeCycles`：政策、顺逆、起运偏移、交运时间、童限、大运与流年。
- `BaziTransit`：指定民用年月日时对应的年/月/日/时干支。
- `BaziCurrentTimeContext`：当前大运、流年、即时流转，以及大运/流年相对本命日主的十神和与四支的冲、合、刑、害、半合。
- `DestinyTimeSignal`：预留给 B3 的时间窗口、信号类型、证据、有效期和政策版本。

流月默认不随十步大运全量展开，以避免记录和 Prompt 无边界增长；调用者按目标年份或当前时点请求。事实层不得含吉凶结论。

## 消费路径

- 八字页面展示大运年谱、交运、当前大运/流年/流转和政策版本。
- 顾问报告把当前大运、流年放在高优先级程序信号中，并明确禁止模型改排。
- 人生 K 线使用确定性大运/流年提供横轴、干支和大运；AI 只能补充解释性评分与摘要，旧随机回退为中性占位。
- B3 Time Engine 直接消费 `src/types/destinyTime.ts` 和本引擎输出。

## 实现与验证资产

- 引擎：`src/games/bazi/time/`
- 八字接入：`src/games/bazi/engine/baziEngineAdapter.ts`
- 报告接入：`src/consultation/reportTemplate.ts`、`src/consultation/prompt.ts`
- K 线：`src/games/lifekline/logic.ts`、`src/games/lifekline/LifeKlinePage.tsx`
- fixture：`src/games/bazi/time/fixtures/baziTimeCases.ts`

## 明确未验证项

本轮按产品负责人要求未运行测试。Z1 必须将 fixture 的起运时间和完整大运序列与第二个独立权威来源交叉核对，覆盖男女顺逆、立春、节气、早晚子时、童限、当前年份超出已生成范围、流月按需展开、上海时区和历史旧记录兼容。
