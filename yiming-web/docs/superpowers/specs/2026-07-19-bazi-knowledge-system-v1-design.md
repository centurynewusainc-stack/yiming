# 八字知识系统 v1 设计说明

## 目标

在 `yiming/` 中先建立一个**面向未来系统使用**的八字知识底座，让八字知识不再散落在 prompt、代码常量和隐性约定里，而是沉淀为统一结构的知识资产。

这次工作的核心不是做 RAG，也不是立刻增强用户报告，而是：

> **先把八字知识从零散素材变成可维护、可读取、可校验的系统资产。**

## 定位

- 面向对象：后续的 prompt 组装、报告协议层、检索层、调试工具和知识维护者。
- 单一任务：建立八字知识目录、知识单元结构和最小读取/校验接口。
- 边界：不做 RAG，不做 embedding，不做图谱，不做报告接入，不做前端知识库页面。

## 为什么现在做这件事

根据 `AI Destiny OS` 总纲，当前阶段产品最重要的三条线是：

1. 可信记录
2. 知识底座
3. 持续陪伴

记录系统已经完成一轮“真正可用化”收口，下一步最合理的方向就是启动“知识系统开始结构化”这条线。

总纲对知识系统的要求很清楚：

- 不停留在 PDF 堆放
- 不停留在 prompt 碎片
- 不停留在临时复制粘贴

而是走向：

```text
知识库
↓
Markdown
↓
Chunk
↓
Metadata
↓
Embedding
```

这意味着 `v1` 最重要的不是“检索已经很聪明”，而是把知识的承载方式先立住。

## 路线选择

### 路线 A：主题库 + 元数据 + 读取器

- 做什么：建立 `knowledge/bazi/` 目录、主题级 Markdown 单元、frontmatter 元数据规则，以及一个最小读取/校验接口。
- 优点：最贴合当前阶段目标，后续接 RAG、prompt、report 都顺。
- 缺点：短期不会直接改善用户可见输出。

### 路线 B：主题库 + 预切块 JSON

- 做什么：在路线 A 基础上，同时生成 chunk 化 JSON 产物。
- 优点：更接近未来检索层。
- 缺点：过早引入派生产物和同步复杂度，超出当前阶段必要范围。

### 路线 C：代码常量知识库

- 做什么：直接在 TypeScript 常量里维护八字知识对象。
- 优点：接入快。
- 缺点：很容易退化回“prompt 碎片和常量堆”，与总纲方向相反。

**推荐路线：A**

## 设计方案

### 1. 范围收敛

`命理知识系统 v1` 采用以下组合：

- 内容底座优先
- 八字优先
- 服务未来系统优先
- 主题级知识单元优先

这意味着：

- 先做八字知识样板，不一开始铺多个方法
- 先做稳定知识载体，不一开始做检索和引用
- 先做主题单元，不做术语词典碎片，也不做整本经典搬运

### 2. 目录结构

建议目录：

```text
knowledge/
  bazi/
    README.md
    themes/
      day-master-strength.md
      five-elements-balance.md
      ten-gods-basics.md
      useful-god-direction.md
      timing-phase-judgment.md
```

结构意图：

- `knowledge/`：未来所有方法知识的总根目录
- `bazi/`：八字域样板
- `themes/`：明确 `v1` 的知识单元粒度是“主题”
- `README.md`：记录当前域的主题列表、命名规范和编写约定

### 3. 知识单元模型

每个主题文档使用：

- frontmatter 元数据
- 正文 Markdown
- 固定 section 顺序

示例：

```md
---
id: bazi.day-master-strength
method: bazi
topic: day-master-strength
title: 日主强弱判断
summary: 用来描述八字里“日主偏强、偏弱、平衡”时的基本解释框架。
tags:
  - bazi
  - day-master
  - strength
  - interpretation
priority: core
sourceType: synthesized
sourceRefs:
  - 滴天髓
  - 子平真诠
status: draft
---

# 日主强弱判断

## What It Is
...

## Why It Matters
...

## Signals
...

## Interpretation Rules
...

## Common Misreadings
...

## Output Guidance
...
```

#### 3.1 元数据字段

- `id`：稳定唯一标识，供未来检索、引用、埋点使用
- `method`：方法域标记，当前固定为 `bazi`
- `topic`：主题名，用于域内过滤和组织
- `title`：人类可读标题
- `summary`：系统快速理解主题用途的摘要
- `tags`：轻量语义标签
- `priority`：如 `core` / `extended`，供后续筛选
- `sourceType`：如 `synthesized`，表明这是整理后的知识而非原始文献直录
- `sourceRefs`：来源追溯入口
- `status`：如 `draft` / `ready`

#### 3.2 正文固定 section

每篇至少包含：

- `What It Is`
- `Why It Matters`
- `Signals`
- `Interpretation Rules`
- `Common Misreadings`
- `Output Guidance`

这样设计不是为了写出“好看的文章”，而是为了让后续程序知道：

- 这篇知识讲什么
- 为什么重要
- 观察什么信号
- 如何解释
- 常见误判是什么
- 输出给用户时应该偏什么口径

### 4. 首批八字主题

`v1` 只做 5 个核心主题：

1. `day-master-strength`
2. `five-elements-balance`
3. `ten-gods-basics`
4. `useful-god-direction`
5. `timing-phase-judgment`

#### 4.1 选择理由

- `day-master-strength`：八字解释入口之一，适合支撑“当前底盘如何”的基础判断
- `five-elements-balance`：连接日主、状态、风险和建议的中层解释桥梁
- `ten-gods-basics`：把结构化盘面翻译成现实语义
- `useful-god-direction`：承接“调什么、补什么、顺什么、忌什么”的建议来源
- `timing-phase-judgment`：支撑“阶段判断”而非伪精确时间预测

#### 4.2 暂不纳入 v1 的内容

- 大运完整体系
- 流年流月流日全展开
- 格局细分大全
- 神煞库
- 经典原文逐章整理
- 财运/婚姻/事业等按人生议题大分专题

这些都重要，但不是当前“先长出稳定解释骨架”的第一批核心内容。

### 5. 最小读取接口

`v1` 只做 3 类程序能力：

- `listKnowledgeTopics(method)`
- `getKnowledgeTopic(id)`
- `validateKnowledgeTopics(method?)`

#### 5.1 `listKnowledgeTopics(method)`

作用：

- 返回某方法域的知识主题列表
- 提供轻量元数据概览
- 供未来调试、筛选、检索前置使用

#### 5.2 `getKnowledgeTopic(id)`

作用：

- 返回单个知识主题的完整结构
- 包括 frontmatter 和正文内容
- 供未来 prompt 拼装、报告接入、知识调试使用

#### 5.3 `validateKnowledgeTopics(method?)`

作用：

- 校验知识主题是否满足当前约定
- 保证“可维护”建立在“可验证”之上

### 6. 校验规则

`v1` 不引入重型 schema 平台，但至少要做这些校验：

- frontmatter 必填字段是否存在
- `id` 是否唯一
- `method` 是否与目录一致
- `topic` 是否与文件名一致或可映射
- `title` / `summary` 是否非空
- `tags` 是否为数组
- `status` 是否为允许值
- 正文是否包含约定 section

校验目标不是“把写文档变难”，而是避免后面接系统时才发现：

- 文档缺字段
- `id` 冲突
- section 名乱掉
- 正文结构无法被程序稳定识别

### 7. 程序边界

`v1` 的程序接口只负责：

- 枚举知识主题
- 读取知识主题
- 校验知识主题

不负责：

- 自动切 chunk
- 自动生成 embedding
- 自动接入检索
- 自动生成 prompt 片段
- 自动注入到报告

### 8. 成功标准

完成后应达到：

- 仓库中存在独立的 `knowledge/bazi/` 知识目录
- 至少 5 个核心八字主题按统一知识单元整理完成
- 每个知识单元带统一 frontmatter
- 每个知识单元满足约定 section 结构
- 系统可以列出、读取、校验这些知识单元
- 有自动化测试保证：
  - 主题数量符合预期
  - `id` 唯一
  - 元数据完整
  - 至少一个主题可成功读取

### 9. 非目标

本阶段明确不做：

- RAG
- Embedding
- 向量检索
- 知识图谱关系建模
- 前端知识页
- 报告接入知识片段
- LLM 自动引用知识
- 多方法同时建库

## 风险与处理

### 风险 1：内容结构化了，但后续系统接入仍然困难

处理：

- frontmatter 和 section 设计直接围绕未来系统消费场景
- 提前保留 `id` / `tags` / `sourceRefs` / `summary` 这些后续高价值字段

### 风险 2：v1 过早引入检索和派生产物，范围膨胀

处理：

- 明确只做目录、主题单元、读取器、校验器
- 不在本阶段生成 chunk JSON 或 embedding

### 风险 3：写出来的是“文档”，不是“系统资产”

处理：

- 以可读取、可列出、可校验为最低程序要求
- 禁止只落 Markdown 不落接口和验证

## 测试与验证

需要验证：

- 主题目录可被程序扫描
- `listKnowledgeTopics('bazi')` 返回预期主题列表
- `getKnowledgeTopic(id)` 能读取单个主题
- `validateKnowledgeTopics('bazi')` 能通过当前样板主题
- 缺失元数据或缺失 section 时校验失败

## 结论

`命理知识系统 v1` 先做成“八字主题级知识底座”，重点不在于立刻让产品变成 RAG 系统，而在于为后续 prompt、报告、检索和图谱演进建立一个稳定、统一、可验证的知识资产层。

它的成功标志不是“已经很聪明”，而是：

> **八字知识已经不再散落，而是能被系统稳定读取和检查。**
