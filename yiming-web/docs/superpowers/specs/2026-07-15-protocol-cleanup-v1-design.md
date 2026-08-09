# 协议层收一层 v1 设计说明

**目标**

在 `yiming/` 已有的固定骨架系统基础上，继续收紧协议层，减少 `liuyao` / `bazi` / `qimen` 三个适配器之间的重复逻辑，并把方法级 prompt 约束从散落的条件分支收成可复用模板，确保后续继续扩方法时不会不断膨胀。

**定位**

- 面向对象：当前主要服务开发演进，不直接新增用户功能。
- 单一任务：让固定骨架系统从“已经能跑”进化到“更像一个真正的协议层”。
- 边界：不新增新方法，不重写页面，不改分享页，不改支付/账号。

## 路线选择

### 路线 A：只抽适配器 helper

- 优点：工程收益立刻可见。
- 缺点：prompt 仍然会继续膨胀。

### 路线 B：只抽 prompt 模板层

- 优点：提示词体系更整洁。
- 缺点：适配器层仍然会重复增长。

### 路线 C：两者都做，但先适配器

- 先收代码协议层，再收 prompt 层。
- 优点：最稳，也最符合当前演进顺序。

**推荐路线：C**

## 设计方案

### 1. 适配器层要抽的重复点

当前 `specializedReport.ts` 里三个方法已经有重复模式：

- `resultCard`
- `whyThisMatters`
- `timing`
- `actionLinks`

虽然内容不同，但结构都相同。

建议新增通用 helper：

```ts
createResultCard(title, items)
createWhyThisMatters(title, summary, reasons)
createTimingSection(title, summary, reasons, windows)
createActionLink(evidence, plainLanguage, action)
```

这些 helper 的任务不是“算命”，而是让协议表达统一、可复用、少重复。

### 2. 适配器层的边界

抽 helper 之后，每个方法适配器只做两件事：

1. 从该方法的结构化 source 中提炼关键数据
2. 把这些数据填进统一 helper

也就是说：

- 六爻负责卦象/动爻/世应/应期方向
- 八字负责日主/五行/阶段重心
- 奇门负责门象/星象/落宫/动作时机

但它们不再重复手写大段模型结构。

### 3. Prompt 层要抽的重复点

当前 prompt 已经有：

- 通用硬性要求
- `liuyaoSpecialInstructions`
- `baziSpecialInstructions`
- `qimenSpecialInstructions`

问题是：

- 结构相似
- 容易越写越长
- 后面加第四种方法时会继续复制

建议抽成：

```ts
buildMethodSpecificInstructions(method)
```

或更清楚一点：

```ts
const METHOD_PROMPT_INSTRUCTIONS = {
  liuyao: ...,
  bazi: ...,
  qimen: ...,
}
```

这样：

- 页面不关心
- 通用 prompt 只负责拼装
- 方法级要求更集中可维护

### 4. 抽象后的结构目标

最终理想分层：

1. `ConsultationReport`：原始报告数据
2. `SpecializedReportModel`：固定骨架协议
3. `method adapters`：各术数适配器
4. `adapter helpers`：通用 section 生成器
5. `prompt builders`：方法级专项约束拼装器
6. `ReportPage`：只消费固定骨架协议

### 5. 本阶段实施边界

v1 只做最小清理：

- 抽 helper
- 抽 method-specific prompt instructions
- 保持现有输出行为不变
- 重点验证重构后 lint / build / test 仍全绿

不做：

- 继续新增方法
- 大规模重命名协议
- 页面层新设计
- 分享页改版

### 6. 测试策略

必须覆盖：

- helper 输出结构稳定
- `buildSpecializedReportModel` 重构后行为不变
- prompt 中 `liuyao` / `bazi` / `qimen` 专项约束仍然存在
- 非对应方法不会泄漏专项约束

### 7. 风险与处理

#### 风险 1：重构中把行为改坏

处理：

- 先用测试锁住现有行为
- 再抽 helper / 模板

#### 风险 2：抽象过度

处理：

- v1 只抽当前已重复 2 次以上的结构
- 不做过度泛化

#### 风险 3：协议层和兼容层继续漂移

处理：

- 这次重构后要明确：
  - `specializedReport.ts` 是主协议层
  - `reportReading.ts` 是兼容层

## 成功标准

- 三个方法适配器的重复结构显著减少。
- prompt 的方法专项约束集中管理。
- 页面行为不变。
- lint / build / test 全通过。
