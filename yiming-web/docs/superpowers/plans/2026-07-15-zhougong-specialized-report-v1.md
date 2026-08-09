# Zhougong Specialized Report V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `zhougong` as the fourth method on top of the fixed `SpecializedReportModel` so dream reports keep recognizable dream-symbol interpretation while gaining plain-language explanation and actionable reminders through the shared skeleton.

**Architecture:** Reuse the existing specialized-report protocol already proven by `liuyao`, `bazi`, and `qimen`, then implement a `zhougong` adapter in `specializedReport`. Keep `ReportPage` unchanged and verify it can render dream-report content through the same shared skeleton, with prompt constraints aligned to dream symbolism rather than pure吉凶话术.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing dream analysis utilities in `src/games/zhougong/logic.ts`, shared report protocol in `src/consultation/specializedReport`.

---

## File Structure

- Modify: `src/consultation/specializedReport/index.ts`
- Create or modify: `src/consultation/specializedReport/zhougong.ts`
- Modify: `src/consultation/specializedReport/types.ts` only if a dedicated `ZhougongSource` type is needed
- Modify: `src/consultation/specializedReport.test.ts`
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`
- Modify: `src/consultation/ReportPage.test.tsx`

## Scope Boundary

This plan does not:

- Build a dream dictionary library
- Add culture/典故 deep-link reading
- Add image generation or dream visualization
- Change `ReportPage` layout rules
- Change share-page behavior

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Zhougong Skeleton Tests

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add a RED test for dream specialization**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('builds a balanced specialized skeleton for zhougong dream reports', () => {
  const dreamReport: ConsultationReport = {
    ...report,
    summary: {
      title: '梦境提醒判断',
      conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'zhougong',
      methodLabel: '周公解梦',
      coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
      explanation: '当前梦境重点在于反复意象和醒后残留感。',
    },
    situation: {
      currentState: '你最近可能在一件未处理完的事情上持续消耗。',
      hiddenFactors: ['压力还没有真正排解'],
      opportunity: '适合先面对最拖着你的那件现实事项。',
      obstacle: '如果继续回避，梦境和现实压力都可能反复出现。',
    },
  }

  const model = buildSpecializedReportModel(
    {
      id: 'thread-zhougong',
      recommendation: {
        method: 'zhougong',
        label: '周公解梦',
        reason: '测试用解梦推荐',
        alternatives: [],
      },
      divinationData: {
        dreamDescription: '我梦见自己一直在追一个人，却总是回到旧房子里。',
        keywords: ['追逐', '旧房子'],
        symbolism: ['未完成事项', '旧事牵动'],
        categories: [{ id: 'emotions', name: '感情姻缘', description: '情感类', keywords: ['恋爱'], color: '#FF69B4' }],
        fortune: 'neutral',
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    dreamReport,
  )

  expect(model.method).toBe('zhougong')
  expect(model.resultCard).not.toBeNull()
  expect(model.resultCard?.items.map((item) => item.label)).toEqual(
    expect.arrayContaining(['梦境主题', '核心意象', '情绪底色', '传统解释重心', '当前提醒方向']),
  )
  expect(model.whyThisMatters).toEqual(
    expect.objectContaining({
      title: '为什么这样看',
      summary: expect.any(String),
      reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
    }),
  )
  expect(model.timing).toEqual(
    expect.objectContaining({
      title: '为什么先看这个时间窗口',
      reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
    }),
  )
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: FAIL because there is no `zhougong` adapter yet and the generic path yields `resultCard: null`.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement the Zhougong Adapter

**Files:**
- Modify: `src/consultation/specializedReport/types.ts`
- Create or modify: `src/consultation/specializedReport/zhougong.ts`
- Modify: `src/consultation/specializedReport/index.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add `ZhougongSource` type**

In `src/consultation/specializedReport/types.ts`, add:

```ts
export type ZhougongSource = {
  dreamDescription: string
  keywords: string[]
  symbolism: string[]
  categories: Array<{
    id: string
    name: string
    description: string
    keywords: string[]
    color: string
  }>
  fortune: 'great' | 'good' | 'neutral' | 'bad' | 'terrible'
}
```

- [ ] **Step 2: Create the adapter file**

Create `src/consultation/specializedReport/zhougong.ts`:

```ts
import type { ConsultationReport, ConsultationThread } from '../types'
import { createActionLink, createResultCard, createTimingSection, createWhyThisMatters, getPrimaryAction, isNonEmptyString, isRecord } from './helpers'
import type { SpecializedReportModel, ZhougongSource } from './types'

const getZhougongSource = (value: unknown): ZhougongSource | null => {
  if (!isRecord(value)) return null
  const { dreamDescription, keywords, symbolism, categories, fortune } = value

  const isCategory = (category: unknown): category is ZhougongSource['categories'][number] =>
    isRecord(category) &&
    isNonEmptyString(category.id) &&
    isNonEmptyString(category.name) &&
    isNonEmptyString(category.description) &&
    Array.isArray(category.keywords) &&
    category.keywords.every(isNonEmptyString) &&
    isNonEmptyString(category.color)

  if (!isNonEmptyString(dreamDescription)) return null
  if (!Array.isArray(keywords) || keywords.length === 0 || !keywords.every(isNonEmptyString)) return null
  if (!Array.isArray(symbolism) || symbolism.length === 0 || !symbolism.every(isNonEmptyString)) return null
  if (!Array.isArray(categories) || categories.length === 0 || !categories.every(isCategory)) return null
  if (!['great', 'good', 'neutral', 'bad', 'terrible'].includes(String(fortune))) return null

  return {
    dreamDescription,
    keywords,
    symbolism,
    categories,
    fortune,
  }
}

const fortuneLabel = (fortune: ZhougongSource['fortune']): string => {
  const map = {
    great: '大吉',
    good: '小吉',
    neutral: '平',
    bad: '小凶',
    terrible: '大凶',
  } as const
  return map[fortune]
}

export const buildZhougongSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
  buildGenericModel: (method: SpecializedReportModel['method'], report: ConsultationReport) => SpecializedReportModel,
): SpecializedReportModel => {
  const base = buildGenericModel('zhougong', report)
  const source = getZhougongSource(thread.divinationData)

  if (!source) return base

  const dreamTheme = source.categories[0]?.name ?? '梦境提醒'
  const symbolismFocus = source.symbolism[0] ?? '潜意识提醒'
  const reminderDirection = report.actionPlan.immediate[0] ?? '先处理现实里最拖着你的那件事。'

  return {
    ...base,
    resultCard: createResultCard('周公解梦重点', [
      { label: '梦境主题', value: dreamTheme },
      { label: '核心意象', value: source.keywords.slice(0, 3).join('、') },
      { label: '情绪底色', value: fortuneLabel(source.fortune) },
      { label: '传统解释重心', value: symbolismFocus },
      { label: '当前提醒方向', value: reminderDirection },
    ]),
    whyThisMatters: createWhyThisMatters(
      '为什么这样看',
      '解梦更强调反复意象、情绪残留和你现实里还没处理完的事情。',
      [
        `梦里反复出现${source.keywords[0]}，说明这类意象正在持续占用你的注意力。`,
        `${symbolismFocus}说明你当前最需要面对的是内心没消化完的旧问题或压力。`,
        '这类梦更适合作为现实提醒，而不是简单当成吉凶签来理解。',
      ],
    ),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ?? source.keywords[0],
        '说明这件事已经在潜意识里反复出现，继续拖着只会加重消耗。',
        getPrimaryAction(report, 0),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ?? source.symbolism[0],
        '说明你需要把梦里的不安翻译成现实里具体能处理的一件事。',
        getPrimaryAction(report, 1),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[2] ?? source.categories[0]?.name ?? '梦境提醒',
        '说明当前更适合先处理情绪和现实边界，而不是继续放任问题拖延。',
        getPrimaryAction(report, 2),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '解梦更适合观察情绪和现实变化是否持续，而不是把时间窗当作精准预测。',
      [
        '7 天用于观察这类情绪或场景是否仍会反复出现。',
        '30 天适合复盘这类困扰是否已经开始影响现实判断。',
        '90 天是判断这类梦境提醒是否已转化为现实变化的重要节点。',
      ],
      [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
```

- [ ] **Step 3: Wire the dispatcher**

In `src/consultation/specializedReport/index.ts`, import `buildZhougongSpecializedReport` and add:

```ts
  if (thread.recommendation.method === 'zhougong' && report.divinationBasis.method === 'zhougong') {
    return buildZhougongSpecializedReport(thread, report, buildGenericModel)
  }
```

- [ ] **Step 4: Add malformed-source fallback test**

Append to `src/consultation/specializedReport.test.ts`:

```ts
it('falls back to a generic skeleton when zhougong source is malformed', () => {
  const model = buildSpecializedReportModel(
    {
      id: 'thread-zhougong-invalid',
      recommendation: {
        method: 'zhougong',
        label: '周公解梦',
        reason: '测试用解梦推荐',
        alternatives: [],
      },
      divinationData: {
        dreamDescription: '',
        keywords: [],
        symbolism: [],
        categories: [],
        fortune: 'neutral',
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    {
      ...report,
      divinationBasis: {
        method: 'zhougong',
        methodLabel: '周公解梦',
        coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
        explanation: '当前梦境重点在于反复意象和醒后残留感。',
      },
    },
  )

  expect(model.resultCard).toBeNull()
  expect(model.whyThisMatters).toBeNull()
  expect(model.timing.title).toBe('时间窗口')
})
```

- [ ] **Step 5: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/consultation/specializedReport/index.ts src/consultation/specializedReport/types.ts src/consultation/specializedReport/zhougong.ts src/consultation/specializedReport.test.ts
git commit -m "feat: add zhougong specialized report adapter"
```

---

### Task 3: Add Zhougong Prompt Constraints

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add a `zhougong` RED test**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires zhougong prompts to explain dream symbols in plain language and give a现实提醒', () => {
  const prompt = buildConsultationReportPrompt(
    {
      category: 'dream',
      question: '我梦见自己一直在追人，又回到旧房子里。',
      background: '醒来后还是很焦虑。',
      focusAreas: ['现实提醒'],
    },
    'zhougong',
    { dream: 'mock' },
  )

  expect(prompt).toContain('明确指出核心梦境意象')
  expect(prompt).toContain('给出传统解释重心')
  expect(prompt).toContain('翻译成现代白话')
  expect(prompt).toContain('给出现实提醒')
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL because there is no `zhougong`-specific instruction block yet.

- [ ] **Step 3: Add `zhougong` prompt block**

In `src/consultation/prompt.ts`, add:

```ts
  zhougong: `
11. 这是周公解梦咨询，必须明确指出核心梦境意象，并说明当前梦境主题。
12. 必须给出传统解释重心，但不能停留在模糊吉凶上。
13. 必须把梦境意象翻译成现代白话，让用户知道这些信号对应的真实压力、牵挂或提醒。
14. 必须给出现实提醒，说明用户此刻更适合面对、整理还是暂缓什么。`,
```

inside the centralized method instruction map.

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "feat: add zhougong prompt constraints"
```

---

### Task 4: Verify Report Page Renders Zhougong Through the Shared Skeleton

**Files:**
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add a `zhougong` render test**

Append this test to `src/consultation/ReportPage.test.tsx`:

```ts
it('renders zhougong specialized content through the shared skeleton', () => {
  getConsultationThread.mockReturnValue({
    ...makeThread(true),
    recommendation: {
      method: 'zhougong',
      label: '周公解梦',
      reason: '梦境适合解梦分析。',
      alternatives: [],
    },
    divinationData: {
      dreamDescription: '我梦见自己一直在追人，又回到旧房子里。',
      keywords: ['追逐', '旧房子'],
      symbolism: ['未完成事项', '旧事牵动'],
      categories: [{ id: 'emotions', name: '感情姻缘', description: '情感类', keywords: ['恋爱'], color: '#FF69B4' }],
      fortune: 'neutral',
    },
    fullReport: {
      ...report,
      summary: {
        title: '梦境提醒判断',
        conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'zhougong',
        methodLabel: '周公解梦',
        coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
        explanation: '当前梦境重点在于反复意象和醒后残留感。',
      },
      situation: {
        currentState: '你最近可能在一件未处理完的事情上持续消耗。',
        hiddenFactors: ['压力还没有真正排解'],
        opportunity: '适合先面对最拖着你的那件现实事项。',
        obstacle: '如果继续回避，梦境和现实压力都可能反复出现。',
      },
    },
    freeReport: {
      ...report,
      summary: {
        title: '梦境提醒判断',
        conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'zhougong',
        methodLabel: '周公解梦',
        coreSignals: ['重复追逐'],
        explanation: '先看核心梦境意象。',
      },
    },
  })

  const markup = renderReportPage()

  expect(markup).toContain('周公解梦重点')
  expect(markup).toContain('梦境主题')
  expect(markup).toContain('为什么这样看')
  expect(markup).toContain('为什么先看这个时间窗口')
})
```

- [ ] **Step 2: Run tests to verify page compatibility**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: PASS without changing `ReportPage.tsx`, proving the shared skeleton can render a fourth method.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/ReportPage.test.tsx
git commit -m "test: cover zhougong specialized report rendering"
```

---

## Self-Review Notes

- Spec coverage: The plan covers the `zhougong` adapter, prompt constraints, and shared page rendering verification.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `SpecializedReportModel` stays unchanged; only a fourth adapter fills it.
