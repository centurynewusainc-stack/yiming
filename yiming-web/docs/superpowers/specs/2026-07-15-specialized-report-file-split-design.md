# 协议层拆文件 v1 设计说明

**目标**

把当前不断增长的 `src/consultation/specializedReport.ts` 拆成多个职责单一的文件，使固定骨架系统从“单文件协议层”升级为“可扩展模块化协议层”，并保持外部行为完全不变。

**定位**

- 面向对象：开发层维护性，不直接新增用户功能。
- 单一任务：只拆文件，不改协议含义、不改页面行为、不新增新方法。
- 边界：对外导出接口尽量保持稳定，现有测试全部继续通过。

## 为什么现在要拆

当前 `specializedReport.ts` 已经承载：

- 协议类型
- 通用 helper
- 六爻 source 解析
- 八字 source 解析
- 奇门 source 解析
- 三个方法适配器
- dispatcher

这已经说明：

- 协议层成立了
- 但文件已经开始承担太多职责

如果继续加方法或继续增强现有方法，不拆的话会继续膨胀。

## 拆分原则

### 1. 按职责拆，不按技术层乱拆

目标结构：

```text
src/consultation/specializedReport/
  types.ts
  helpers.ts
  liuyao.ts
  bazi.ts
  qimen.ts
  index.ts
```

### 2. 对外入口单一

外部消费端只认：

```ts
src/consultation/specializedReport/index.ts
```

页面和兼容层都不直接 import `liuyao.ts` / `bazi.ts` / `qimen.ts`。

### 3. 先做“无行为变化重构”

第一版不做：

- helper 再抽新语义
- adapter 行为调整
- prompt 行为调整

只做：

- 代码拆分
- import/export 收口
- 测试全绿

## 文件职责

### `types.ts`

只放：

- `SpecializedReportModel`
- `LiuyaoSource`
- `BaziSource`
- `QimenSource`

### `helpers.ts`

只放通用 helper：

- `createResultCard`
- `createWhyThisMatters`
- `createTimingSection`
- `createActionLink`
- 可能还包括：
  - `formatSentence`
  - `joinSentences`
  - `isRecord`
  - `isNonEmptyString`

### `liuyao.ts`

只放：

- `getLiuyaoSource`
- `buildLiuyaoSpecializedReport`
- 六爻局部辅助逻辑（行位格式化、行位校验等）

### `bazi.ts`

只放：

- `getBaziSource`
- `buildBaziSpecializedReport`
- 八字局部辅助逻辑（五行重心等）

### `qimen.ts`

只放：

- `getQimenSource`
- `buildQimenSpecializedReport`

### `index.ts`

只放：

- `buildSpecializedReportModel`
- 从子模块 re-export 需要暴露的类型

这里负责 dispatcher：

- `liuyao`
- `bazi`
- `qimen`
- generic fallback

## 页面层和兼容层怎么变

### 页面层

`ReportPage` 之后只从：

```ts
src/consultation/specializedReport/index.ts
```

拿 `buildSpecializedReportModel`。

### 兼容层

`reportReading.ts` 也只从统一入口拿协议，而不直接依赖各方法文件。

这能保证：

- 页面不感知 adapter 文件拆分
- 兼容层不感知 adapter 文件拆分

## 测试策略

这次重构的关键不是加新功能，而是防止行为回归。

所以测试重点是：

- 原有 `specializedReport.test.ts` 继续通过
- `ReportPage.test.tsx` 继续通过
- `reportReading.test.ts` 继续通过
- 不额外引入新行为断言，除非拆分导致需要锁住 import 边界

## 非目标

本阶段不做：

- 新增方法
- 页面 UI 调整
- 分享页重构
- prompt 文案改写
- 协议字段改名

## 风险与处理

### 风险 1：循环依赖

处理：

- `index.ts` 只做汇总和 dispatcher
- 各方法文件只依赖 `types.ts` 和 `helpers.ts`
- 避免方法文件之间互相 import

### 风险 2：兼容层漂移

处理：

- 保证 `reportReading.ts` 仍然只依赖统一入口

### 风险 3：拆文件后测试回归

处理：

- 先不变行为
- 用现有测试全覆盖验证

## 成功标准

- `specializedReport.ts` 不再承担全部职责
- 三个方法适配器有独立文件边界
- 页面和兼容层只依赖统一入口
- lint / build / test 全通过
