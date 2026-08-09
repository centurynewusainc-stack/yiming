# Bazi Knowledge System V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first program-readable Bazi knowledge base in `yiming/` with topic-level Markdown files, metadata rules, and a minimal read/validate interface.

**Architecture:** Keep the first version deliberately narrow: add a `knowledge/bazi/` content tree plus a small `src/knowledge/` reader/validator module that scans files from disk, parses frontmatter and markdown sections, and exposes list/get/validate APIs. Tests prove the content is present, the metadata contract holds, and invalid knowledge units fail validation without yet integrating this layer into prompts, reports, or retrieval.

**Tech Stack:** TypeScript, Node fs/path, Vitest, Markdown files with frontmatter

---

### Task 1: Create the Bazi Knowledge Content Tree

**Files:**
- Create: `knowledge/bazi/README.md`
- Create: `knowledge/bazi/themes/day-master-strength.md`
- Create: `knowledge/bazi/themes/five-elements-balance.md`
- Create: `knowledge/bazi/themes/ten-gods-basics.md`
- Create: `knowledge/bazi/themes/useful-god-direction.md`
- Create: `knowledge/bazi/themes/timing-phase-judgment.md`
- Test: `src/knowledge/baziKnowledgeContent.test.ts`

- [ ] **Step 1: Write the failing content presence test**

```ts
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const knowledgeRoot = path.join(process.cwd(), 'knowledge', 'bazi')
const themesDir = path.join(knowledgeRoot, 'themes')

describe('bazi knowledge content tree', () => {
  it('contains the README and five core theme files', () => {
    expect(fs.existsSync(path.join(knowledgeRoot, 'README.md'))).toBe(true)

    const files = fs.readdirSync(themesDir).sort()

    expect(files).toEqual([
      'day-master-strength.md',
      'five-elements-balance.md',
      'ten-gods-basics.md',
      'timing-phase-judgment.md',
      'useful-god-direction.md',
    ])
  })
})
```

- [ ] **Step 2: Run the content test to verify it fails**

Run: `npm test -- src/knowledge/baziKnowledgeContent.test.ts`
Expected: FAIL because `knowledge/bazi/` and the five theme files do not exist yet.

- [ ] **Step 3: Create the README and five theme Markdown files with frontmatter skeletons**

`knowledge/bazi/README.md`

```md
# Bazi Knowledge V1

This directory contains the first structured Bazi knowledge topics for future system use in `yiming/`.

## Theme Files

- `themes/day-master-strength.md`
- `themes/five-elements-balance.md`
- `themes/ten-gods-basics.md`
- `themes/useful-god-direction.md`
- `themes/timing-phase-judgment.md`

## Authoring Rules

- Every topic file must include frontmatter metadata.
- Every topic file must include the fixed sections used by the validator.
- Topics are written for future system consumption first, not for direct end-user display.
```

`knowledge/bazi/themes/day-master-strength.md`

```md
---
id: bazi.day-master-strength
method: bazi
topic: day-master-strength
title: 日主强弱判断
summary: 说明八字里如何理解日主偏强、偏弱与平衡状态，以及为什么这会影响后续解释方向。
tags:
  - bazi
  - day-master
  - strength
priority: core
sourceType: synthesized
sourceRefs:
  - 滴天髓
  - 子平真诠
status: draft
---

# 日主强弱判断

## What It Is
日主强弱是八字解释中的基础判断，用来说明命局核心承载力是否充足，以及后续解释应偏向补扶还是疏泄。

## Why It Matters
如果日主强弱判断偏差，后面的五行平衡、十神解释和建议方向都容易失真。

## Signals
- 月令是否得气
- 同类五行是否有根有帮
- 异类五行是否过强压制

## Interpretation Rules
- 日主偏弱时，更重视承载力、资源与补扶方向。
- 日主偏强时，更重视疏泄、制衡与输出方向。
- 日主相对平衡时，解释重点转向结构协调与阶段重心。

## Common Misreadings
- 把单一五行多寡直接等同于日主强弱。
- 忽略月令和整体结构，只看表面数量。

## Output Guidance
输出时应先说明“底盘承载力如何”，再解释为什么后续建议偏向稳住、补足、疏导或顺势。
```

`knowledge/bazi/themes/five-elements-balance.md`

```md
---
id: bazi.five-elements-balance
method: bazi
topic: five-elements-balance
title: 五行平衡判断
summary: 说明五行偏旺、偏弱与失衡状态的解释框架，以及它如何连接到状态、风险和建议。
tags:
  - bazi
  - five-elements
  - balance
priority: core
sourceType: synthesized
sourceRefs:
  - 滴天髓
  - 穷通宝鉴
status: draft
---

# 五行平衡判断

## What It Is
五行平衡判断用于说明命局内部资源如何分布，哪些力量过强、过弱或相互牵制。

## Why It Matters
五行状态决定后续解释更偏向压力、资源、行动节奏还是关系协调。

## Signals
- 哪一类五行明显偏旺
- 哪一类五行明显不足
- 五行之间是否形成持续生扶或持续耗泄

## Interpretation Rules
- 偏旺的五行不一定是优势，要看是否破坏整体平衡。
- 偏弱的五行不一定代表坏结果，要看是否刚好需要补足。
- 平衡判断应和日主强弱一起看，而不是孤立输出。

## Common Misreadings
- 把“五行多”直接理解为“越多越好”。
- 用静态好坏标签替代结构性判断。

## Output Guidance
输出时应把五行状态翻译成普通用户能理解的“当前状态偏向”“主要失衡点”和“建议调节方向”。
```

`knowledge/bazi/themes/ten-gods-basics.md`

```md
---
id: bazi.ten-gods-basics
method: bazi
topic: ten-gods-basics
title: 十神基础语义
summary: 说明十神在八字解释中的基础现实语义，以及如何避免把十神直接说成固定吉凶标签。
tags:
  - bazi
  - ten-gods
  - interpretation
priority: core
sourceType: synthesized
sourceRefs:
  - 子平真诠
  - 三命通会
status: draft
---

# 十神基础语义

## What It Is
十神是把命局结构翻译成人生议题和行为特征的中间层，不是单纯术语列表。

## Why It Matters
如果没有十神层，系统很难把盘面信息稳定转换为事业、关系、资源、表达和压力等现实语言。

## Signals
- 哪类十神更突出
- 十神之间是生扶还是冲突
- 十神所代表的议题是否集中出现

## Interpretation Rules
- 十神应看结构关系，不应用单个词条定人生结论。
- 同一十神在不同日主强弱和五行背景下，语义重心会变化。
- 十神解释应服务于现实议题翻译，而不是堆术语。

## Common Misreadings
- 把十神直接理解为固定吉凶好坏。
- 把十神个性描述当成无条件成立的标签。

## Output Guidance
输出时应优先说明十神映射到哪些现实议题，再说明为什么这些议题在当前阶段更重要。
```

`knowledge/bazi/themes/useful-god-direction.md`

```md
---
id: bazi.useful-god-direction
method: bazi
topic: useful-god-direction
title: 用神方向判断
summary: 说明用神方向在八字解释中的作用，以及如何把“调什么、补什么、顺什么”翻译成建议框架。
tags:
  - bazi
  - useful-god
  - guidance
priority: core
sourceType: synthesized
sourceRefs:
  - 子平真诠
  - 穷通宝鉴
status: draft
---

# 用神方向判断

## What It Is
用神方向用于指出命局当前更需要什么样的调节力量，帮助解释建议为什么偏向某个方向。

## Why It Matters
它直接影响建议生成，是把结构判断连接到行动建议的关键层。

## Signals
- 当前最失衡的结构点
- 哪类力量能缓冲冲突或补足短板
- 哪类力量会进一步放大问题

## Interpretation Rules
- 用神方向强调“调节和承接”，不是简单吉物推荐。
- 用神应结合日主强弱、五行平衡和阶段任务一起解释。
- 输出应强调方向感，而不是神秘化表述。

## Common Misreadings
- 把用神理解成单一物件或口号。
- 忽略当前阶段任务，只给抽象补救建议。

## Output Guidance
输出时应先说“当前更适合补什么/顺什么”，再翻译成现实行动方向，如节奏、资源、表达或关系策略。
```

`knowledge/bazi/themes/timing-phase-judgment.md`

```md
---
id: bazi.timing-phase-judgment
method: bazi
topic: timing-phase-judgment
title: 阶段判断与时间节奏
summary: 说明八字解释中的阶段感和时间判断应如何表达，避免伪装成精准应期预测。
tags:
  - bazi
  - timing
  - phase
priority: core
sourceType: synthesized
sourceRefs:
  - 滴天髓
  - 子平真诠
status: draft
---

# 阶段判断与时间节奏

## What It Is
阶段判断用于表达当前命理解释更适合落在短期、中期还是阶段性观察点，而不是伪装成精确时点预测。

## Why It Matters
这决定了系统是输出可信的“阶段节奏提醒”，还是输出误导性的精准时间承诺。

## Signals
- 当前判断更偏底盘、趋势还是事件窗口
- 是否存在足够强的节奏变化信号
- 是否更适合先观察反馈而不是立刻下定论

## Interpretation Rules
- 八字更适合表达阶段重心和观察窗口，不宜伪装成精确应期。
- 时间表达应服务“何时复盘、何时观察、何时调整”，而非给出神秘确定感。
- 若信号不足，应坦白说明需要阶段观察。

## Common Misreadings
- 把阶段判断误说成精确日期预测。
- 没有节奏依据也强行给出确定时间点。

## Output Guidance
输出时优先使用“当前阶段”“近期观察点”“下一轮复盘窗口”这类语言，而不是装作已经知道具体结果何日发生。
```
