# Palmistry Specialized Report V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `palmistry` as the fifth method on top of the fixed `SpecializedReportModel` so image-driven hand analysis can render through the shared skeleton with recognizable palm-line features, plain-language interpretation, and actionable reminders.

**Architecture:** Reuse the same specialized-report protocol already proven by `liuyao`, `bazi`, `qimen`, and `zhougong`, then implement a `palmistry` adapter that maps AI/feature descriptions into result-card labels, explanatory sections, timing, and evidence-linked actions. Keep `ReportPage` unchanged and verify it can render palmistry through the shared skeleton without page-specific layout logic.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing palmistry page/service flow in `src/games/palmistry/PalmistryPage.tsx`, shared report protocol in `src/consultation/specializedReport`.

---

## File Structure

- Modify: `src/consultation/specializedReport/types.ts`
- Create or modify: `src/consultation/specializedReport/palmistry.ts`
- Modify: `src/consultation/specializedReport/index.ts`
- Modify: `src/consultation/specializedReport.test.ts`
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`
- Modify: `src/consultation/ReportPage.test.tsx`

## Scope Boundary

This plan does not:

- Add palm-line visual overlays
- Add image annotation UI
- Add multi-hand comparison
- Change ReportPage layout
- Change share-page behavior

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Palmistry Skeleton Tests

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add a RED test for palmistry specialization**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('builds a balanced specialized skeleton for palmistry reports', () => {
  const palmistryReport: ConsultationReport = {
    ...report,
    summary: {
      title: '手相状态判断',
      conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'palmistry',
      methodLabel: '手相分析',
      coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
      explanation: '当前手相重点在于主线状态和近期干扰纹。',
    },
    situation: {
      currentState: '你当前的整体状态并未失稳，但情绪和判断容易被额外事务打断。',
      hiddenFactors: ['近期分心较多'],
      opportunity: '适合先把节奏收回来，再处理最重要的一件事。',
      obstacle: '如果继续同时拉太多事情，会放大消耗。',
    },
  }

  const model = buildSpecializedReportModel(
    {
      id: 'thread-palmistry',
      recommendation: {
        method: 'palmistry',
        label: '手相分析',
        reason: '测试用手相推荐',
        alternatives: [],
      },
      divinationData: {
        lineSummary: '三大主线整体可辨，但中段有干扰纹。',
        lifeLine: '较长但中段杂纹增多',
        headLine: '较直但有干扰纹',
        heartLine: '起伏较明显',
        notes: ['先稳住节奏', '减少分心'],
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    palmistryReport,
  )

  expect(model.method).toBe('palmistry')
  expect(model.resultCard).not.toBeNull()
  expect(model.resultCard?.items.map((item) => item.label)).toEqual(
    expect.arrayContaining(['掌纹整体状态', '生命线特征', '智慧线特征', '感情线特征', '当前提醒方向']),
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

Expected: FAIL because there is no `palmistry` adapter yet and the generic path yields `resultCard: null`.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement the Palmistry Adapter

**Files:**
- Modify: `src/consultation/specializedReport/types.ts`
- Create or modify: `src/consultation/specializedReport/palmistry.ts`
- Modify: `src/consultation/specializedReport/index.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add `PalmistrySource` type**

In `src/consultation/specializedReport/types.ts`, add:

```ts
export type PalmistrySource = {
  lineSummary: string
  lifeLine: string
  headLine: string
  heartLine: string
  notes: string[]
}
```

- [ ] **Step 2: Create the adapter file**

Create `src/consultation/specializedReport/palmistry.ts`:

```ts
import type { ConsultationMethod, ConsultationReport, ConsultationThread } from '../types'
import {
  createActionLink,
  createResultCard,
  createTimingSection,
  createWhyThisMatters,
  getPrimaryAction,
  isNonEmptyString,
  isRecord,
} from './helpers'
import type { PalmistrySource, SpecializedReportModel } from './types'

const getPalmistrySource = (value: unknown): PalmistrySource | null => {
  if (!isRecord(value)) return null
  const { lineSummary, lifeLine, headLine, heartLine, notes } = value

  if (!isNonEmptyString(lineSummary) || !isNonEmptyString(lifeLine) || !isNonEmptyString(headLine) || !isNonEmptyString(heartLine)) {
    return null
  }

  if (!Array.isArray(notes) || notes.length === 0 || !notes.every(isNonEmptyString)) {
    return null
  }

  return { lineSummary, lifeLine, headLine, heartLine, notes }
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

export const buildPalmistrySpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('palmistry', report)
  const source = getPalmistrySource(thread.divinationData)

  if (!source) return base

  return {
    ...base,
    resultCard: createResultCard('手相分析重点', [
      { label: '掌纹整体状态', value: source.lineSummary },
      { label: '生命线特征', value: source.lifeLine },
      { label: '智慧线特征', value: source.headLine },
      { label: '感情线特征', value: source.heartLine },
      { label: '当前提醒方向', value: source.notes[0] ?? getPrimaryAction(report, 0) },
    ]),
    whyThisMatters: createWhyThisMatters(
      '为什么这样看',
      '手相分析更强调主线状态、干扰纹和近期是否出现额外消耗。',
      [
        `生命线特征“${source.lifeLine}”说明你当前整体承压与恢复节奏的状态。`,
        `智慧线特征“${source.headLine}”说明近期判断和专注力是否容易被打断。`,
        `感情线特征“${source.heartLine}”说明近期情绪波动是否会影响现实决策。`,
      ],
    ),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ?? source.lifeLine,
        '说明你当前的基础状态还在，但最近的消耗已经开始增加。',
        getPrimaryAction(report, 0),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ?? source.headLine,
        '说明判断力并没有消失，但容易被额外杂事分散。',
        getPrimaryAction(report, 1),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[2] ?? source.heartLine,
        '说明情绪层面的起伏可能会放大现实里的压力感。',
        getPrimaryAction(report, 2),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '手相分析更适合看状态有没有逐步稳定，而不是把掌纹变化当成短期预测。',
      [
        '7天用于观察近期状态是否继续波动。',
        '30天适合复盘节奏有没有开始收稳。',
        '90天是判断这类状态是否形成长期趋势的重要节点。',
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

In `src/consultation/specializedReport/index.ts`, import `buildPalmistrySpecializedReport` and add:

```ts
  if (thread.recommendation.method === 'palmistry' && report.divinationBasis.method === 'palmistry') {
    return buildPalmistrySpecializedReport(thread, report, buildGenericModel)
  }
```

- [ ] **Step 4: Add malformed-source fallback test**

Append to `src/consultation/specializedReport.test.ts`:

```ts
it('falls back to a generic skeleton when palmistry source is malformed', () => {
  const model = buildSpecializedReportModel(
    {
      id: 'thread-palmistry-invalid',
      recommendation: {
        method: 'palmistry',
        label: '手相分析',
        reason: '测试用手相推荐',
        alternatives: [],
      },
      divinationData: {
        lineSummary: '',
        lifeLine: '',
        headLine: '',
        heartLine: '',
        notes: [],
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    {
      ...report,
      divinationBasis: {
        method: 'palmistry',
        methodLabel: '手相分析',
        coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
        explanation: '当前手相重点在于主线状态和近期干扰纹。',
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
git add src/consultation/specializedReport/types.ts src/consultation/specializedReport/palmistry.ts src/consultation/specializedReport/index.ts src/consultation/specializedReport.test.ts
git commit -m "feat: add palmistry specialized report adapter"
```

---

### Task 3: Add Palmistry Prompt Constraints

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add a `palmistry` RED test**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires palmistry prompts to identify palm features, explain them plainly, and give a practical reminder', () => {
  const prompt = buildConsultationReportPrompt(
    {
      category: 'fortune',
      question: '看看我最近整体状态怎么样？',
      background: '我上传了一张手掌照片。',
      focusAreas: ['现实提醒'],
    },
    'palmistry',
    { image: 'mock-palm' },
  )

  expect(prompt).toContain('明确指出核心掌纹特征')
  expect(prompt).toContain('解释这些特征为什么重要')
  expect(prompt).toContain('翻译成普通用户能读懂的语言')
  expect(prompt).toContain('给出现实提醒')
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL because there is no `palmistry`-specific instruction block yet.

- [ ] **Step 3: Add `palmistry` prompt block**

In `src/consultation/prompt.ts`, add:

```ts
  palmistry: `
11. 这是手相分析咨询，必须明确指出核心掌纹特征，并说明当前整体状态的重点。
12. 必须解释这些掌纹特征为什么重要，而不是只报相学术语。
13. 必须把掌纹特征翻译成普通用户能读懂的语言，并给出现实提醒，而不是只评价性格。`,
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
git commit -m "feat: add palmistry prompt constraints"
```

---

### Task 4: Verify Report Page Renders Palmistry Through the Shared Skeleton

**Files:**
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add a `palmistry` render test**

Append this test to `src/consultation/ReportPage.test.tsx`:

```ts
it('renders palmistry specialized content through the shared skeleton', () => {
  getConsultationThread.mockReturnValue({
    ...makeThread(true),
    recommendation: {
      method: 'palmistry',
      label: '手相分析',
      reason: '手相适合看近期状态。',
      alternatives: [],
    },
    divinationData: {
      lineSummary: '主线清晰，但中段有干扰纹。',
      lifeLine: '较长但中段杂纹增多',
      headLine: '较直但有干扰纹',
      heartLine: '起伏较明显',
      notes: ['先稳住节奏', '减少分心'],
    },
    fullReport: {
      ...report,
      summary: {
        title: '手相状态判断',
        conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'palmistry',
        methodLabel: '手相分析',
        coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
        explanation: '当前手相重点在于主线状态和近期干扰纹。',
      },
      situation: {
        currentState: '你当前整体并未失稳，但容易被额外事务打断。',
        hiddenFactors: ['近期分心较多'],
        opportunity: '适合先把节奏收回来，再处理最重要的一件事。',
        obstacle: '如果继续同时拉太多事情，会放大消耗。',
      },
    },
    freeReport: {
      ...report,
      summary: {
        title: '手相状态判断',
        conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'palmistry',
        methodLabel: '手相分析',
        coreSignals: ['生命线较长'],
        explanation: '先看主线状态。',
      },
    },
  })

  const markup = renderReportPage()

  expect(markup).toContain('手相分析重点')
  expect(markup).toContain('掌纹整体状态')
  expect(markup).toContain('生命线特征')
  expect(markup).toContain('智慧线特征')
  expect(markup).toContain('感情线特征')
  expect(markup).toContain('为什么这样看')
  expect(markup).toContain('为什么先看这个时间窗口')
})
```

- [ ] **Step 2: Run tests to verify page compatibility**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: PASS without changing `ReportPage.tsx`, proving the shared skeleton can render a fifth method.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/ReportPage.test.tsx
git commit -m "test: cover palmistry specialized report rendering"
```

---

## Self-Review Notes

- Spec coverage: The plan covers the `palmistry` adapter, prompt constraints, and shared page rendering verification.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `SpecializedReportModel` stays unchanged; only a fifth adapter fills it.
