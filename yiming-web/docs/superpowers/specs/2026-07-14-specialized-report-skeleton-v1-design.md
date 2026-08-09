# 专项报告固定骨架系统 v1 设计说明

**目标**

在 `yiming/` 中建立一套固定、可复用的专项报告骨架协议，使六爻、八字、奇门等术数不再各自手写报告页面结构，而是统一输出到同一个“专项报告模型”，再由页面统一渲染。

**定位**

- 面向对象：当前先服务 `liuyao`，但设计上必须能扩展到 `bazi`、`qimen`、`zhougong`、`palmistry`。
- 单一任务：先把“专项报告如何表达”抽象为固定协议，不再继续对单一术数做临时补丁式增强。
- 边界：v1 只要求 `liuyao` 先接入，不要求其他术数同时迁移。

## 为什么要做这一层

当前 `yiming/` 已经有：

- 通用 `ConsultationReport`
- `reportReading.ts` 中的阅读模型
- 六爻专项化 v1 / v2

但问题是：

- 六爻专项字段是就地加出来的
- 页面渲染逻辑仍然较强依赖六爻特例
- 如果接下来做八字/奇门，很容易再次复制一套类似逻辑

所以必须先把：

`页面骨架`

与：

`术数专项内容`

拆开。

## 路线选择

### 路线 A：展示层骨架

- 只统一页面怎么渲染。
- 各术数自己产出不同结构，页面去适配。
- 优点：改动快。
- 缺点：底层继续散，后续难维护。

### 路线 B：数据模型层骨架

- 统一“专项报告模型”。
- 页面、prompt、专项适配器都围绕这个协议工作。
- 优点：最稳，最接近“skill / 协议系统”。
- 缺点：需要先做抽象。

### 路线 C：Prompt 层骨架

- 先强制 AI 输出统一结构。
- 页面和模型后面再适配。
- 优点：约束强。
- 缺点：页面和逻辑会短期失配。

**推荐路线：B**

## 设计方案

### 1. 新增统一专项报告模型

建议新增一个统一模型，例如：

```ts
interface SpecializedReportModel {
  method: 'liuyao' | 'bazi' | 'qimen' | 'zhougong' | 'palmistry'
  verdict: {
    title: string
    conclusion: string
    confidence: string
  }
  resultCard: {
    title: string
    items: Array<{
      label: string
      value: string
    }>
  } | null
  whyThisMatters: {
    title: string
    summary: string
    reasons: string[]
  } | null
  evidence: {
    title: string
    items: string[]
    explanation: string
  }
  translation: {
    title: string
    text: string
  }
  actionLinks: Array<{
    evidence: string
    plainLanguage: string
    action: string
  }>
  timing: {
    title: string
    summary: string
    reasons: string[]
    windows: Array<{
      label: string
      text: string
    }>
  }
  warnings: string[]
}
```

### 2. 模型含义

#### 2.1 `verdict`

适用于所有术数。

- 当前判断
- 一句话结论
- 判断强度

#### 2.2 `resultCard`

这是术数差异化最强的部分。

例如：

- 六爻：本卦 / 变卦 / 动爻 / 世爻 / 应爻 / 用神提示
- 八字：日主 / 格局 / 用神 / 大运阶段
- 奇门：用神落宫 / 门星神 / 时间窗口

页面不关心它是什么内容，只认：

- `title`
- `items[]`

#### 2.3 `whyThisMatters`

统一承载“为什么这样看”。

各术数都可以用这层解释：

- 为什么重点看这个信号
- 为什么这是当前最关键的判断依据

#### 2.4 `evidence`

统一承载术数依据标签和解释。

#### 2.5 `translation`

统一承载白话解释。

#### 2.6 `actionLinks`

统一承载：

`依据 -> 白话 -> 动作`

这是整个固定骨架最重要的规范之一。

#### 2.7 `timing`

统一承载时间窗口与“为什么先看这些窗口”。

#### 2.8 `warnings`

统一承载误判提醒。

### 3. 新增术数适配器层

页面不再直接吃 `reportReading.ts` 里的六爻特例，而是通过适配器产出统一模型。

建议结构：

```ts
buildLiuyaoSpecializedReport(...)
buildBaziSpecializedReport(...)
buildQimenSpecializedReport(...)
```

v1 只先实现：

```ts
buildLiuyaoSpecializedReport(...)
```

### 4. 页面层职责变化

`ReportPage` 不再写死“六爻块、解释块、时间块”。

而是统一渲染：

```text
verdict
resultCard
whyThisMatters
evidence
translation
actionLinks
timing
warnings
```

这意味着：

- 页面层稳定
- 术数差异只在适配器里体现

### 5. 六爻接入方式

v1 先只迁移 `liuyao`：

- 利用已有 `divinationData`
- 利用已有 `ConsultationReport`
- 通过 `buildLiuyaoSpecializedReport()` 生成统一骨架模型

不要求同时改造其他术数。

### 6. Prompt 层如何跟进

Prompt 不直接面向页面，而要逐步面向专项骨架模型。

也就是说：

- prompt 约束六爻必须提供哪些信号
- 适配器决定这些信号如何落入统一骨架

这样后续八字/奇门也能沿用相同设计。

### 7. 测试策略

必须新增和调整测试，覆盖：

- 统一骨架模型能被六爻适配器生成
- `resultCard` 对六爻包含稳定字段
- `whyThisMatters` / `timing` 存在且结构固定
- `ReportPage` 使用统一骨架渲染
- 锁定状态下不泄露专项块

### 8. 非目标

本阶段不做：

- 八字/奇门正式迁移
- 新分享页改版
- 账号系统
- 支付系统
- 完整六爻引擎

## 风险与处理

### 风险 1：抽象过早，导致实现很重

处理：

- v1 只抽最小统一模型
- 只迁移六爻一个适配器

### 风险 2：统一骨架太抽象，不足以表达各术数差异

处理：

- 用 `resultCard` + `whyThisMatters` + `timing` 这些弹性区承接差异

### 风险 3：页面迁移过程中 paywall 泄露

处理：

- 锁定状态仍只显示 freeReport 对应的骨架内容
- 专项块默认放在已解锁区

## 成功标准

- 六爻不再靠单独 patch 渲染，而是走统一专项骨架协议。
- 页面层不再强耦合某个术数。
- 后续八字/奇门能按同一协议迁移。
- lint / build / test 全通过。
