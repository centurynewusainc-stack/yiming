# Specialized Report Skeleton V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Introduce a fixed specialized-report protocol in `yiming/` so the report page renders a single reusable skeleton and `liuyao` becomes the first adapter rather than a page-specific special case.

**Architecture:** Keep the current `ConsultationReport` and storage flow intact, and add a new `SpecializedReportModel` plus adapter layer that maps existing reports and `divinationData` into a stable section protocol. First migrate `liuyao` to the new adapter and make `ReportPage` read the generic skeleton rather than hand-picking `liuyao`-specific blocks.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing consultation modules in `src/consultation/*`, existing `generateHexagram()` data in `src/games/liuyao/logic.ts`.

---

## File Structure

- Create: `src/consultation/specializedReport.ts`
  - Owns `SpecializedReportModel` and adapter helpers.
- Create: `src/consultation/specializedReport.test.ts`
  - Tests the new fixed skeleton and `liuyao` adapter.
- Modify: `src/consultation/ReportPage.tsx`
  - Render from the fixed skeleton instead of directly composing `reportReading` output.
- Modify: `src/consultation/ReportPage.test.tsx`
  - Assert the generic skeleton sections render and stay gated.
- Modify: `src/consultation/reportReading.ts`
  - Either become a thin compatibility helper or delegate to the new skeleton adapter while keeping existing exports stable during migration.

## Scope Boundary

This plan does not:

- Migrate `bazi`, `qimen`, `zhougong`, or `palmistry` to the new adapter
- Redesign share page
- Change payment/account systems
- Replace `ConsultationReport` storage schema
- Build a full `liuyao` engine

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Tests for the Fixed Skeleton Model

**Files:**
- Create: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Write the skeleton RED test**

Create `src/consultation/specializedReport.test.ts` with this test fixture and first test:

```ts
import { describe, expect, it } from 'vitest'
import { buildSpecializedReportModel } from './specializedReport'
import type { ConsultationReport, ConsultationThread } from './types'

const report: ConsultationReport = {
  summary: {
    title: '关系走势判断',
    conclusion: '当前更适合先观察对方反馈，再决定是否主动推进。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['世爻受制', '应爻不稳', '动爻提示延迟'],
    explanation: '当前卦象显示互动节奏偏慢，需要先看真实信号。',
  },
  situation: {
    currentState: '局势仍有回应空间，但推进阻力较大。',
    hiddenFactors: ['节奏反复'],
    opportunity: '用低压力方式重新建立联系。',
    obstacle: '急于求成会放大误判。',
  },
  riskWarnings: ['不要连续追问', '不要把短期沉默直接解读为拒绝'],
  actionPlan: {
    immediate: ['先停一停，观察三天内反馈', '只发一次低压力消息'],
    shortTerm: ['根据回复质量决定下一步', '保留自己的节奏感'],
    avoid: ['情绪化追问'],
  },
  timeline: {
    sevenDays: '先看是否恢复基本互动。',
    thirtyDays: '再判断是否有继续推进的空间。',
    ninetyDays: '九十天内看是否适合继续投入。',
  },
  followUpSuggestions: ['对方最近真实压力点是什么？'],
}

const thread = {
  id: 'thread-liuyao',
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
  },
  divinationData: {
    originalHexagram: { name: '乾为天' },
    changedHexagram: { name: '天风姤' },
    movingLines: [1, 4],
    worldYao: 3,
    responseYao: 6,
  },
} as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>

describe('buildSpecializedReportModel', () => {
  it('builds a fixed skeleton for liuyao reports', () => {
    const model = buildSpecializedReportModel(thread, report)

    expect(model).toEqual(
      expect.objectContaining({
        method: 'liuyao',
        verdict: expect.objectContaining({
          title: '当前判断',
          conclusion: report.summary.conclusion,
        }),
        resultCard: expect.objectContaining({
          title: '六爻卦象结果',
        }),
        whyThisMatters: expect.objectContaining({
          title: '为什么这样看',
        }),
        timing: expect.objectContaining({
          title: '为什么先看这个时间窗口',
        }),
      }),
    )
  })
})
```

- [ ] **Step 2: Add a non-`liuyao` red test**

Append:

```ts
it('falls back to a generic skeleton for non-liuyao methods', () => {
  const model = buildSpecializedReportModel(
    {
      ...thread,
      recommendation: {
        method: 'qimen',
        label: '奇门决策',
      },
    },
    {
      ...report,
      divinationBasis: {
        ...report.divinationBasis,
        method: 'qimen',
        methodLabel: '奇门决策',
      },
    },
  )

  expect(model.method).toBe('qimen')
  expect(model.resultCard).toBeNull()
  expect(model.whyThisMatters).toBeNull()
})
```

- [ ] **Step 3: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: FAIL because `specializedReport.ts` does not exist.

- [ ] **Step 4: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement the Specialized Report Protocol and Liuyao Adapter

**Files:**
- Create: `src/consultation/specializedReport.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Create the protocol types**

Create `src/consultation/specializedReport.ts` with:

```ts
import type { ConsultationMethod, ConsultationReport, ConsultationThread } from './types'

export interface SpecializedReportModel {
  method: ConsultationMethod
  verdict: {
    title: string
    conclusion: string
    confidence: string
  }
  resultCard: {
    title: string
    items: Array<{ label: string; value: string }>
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
    windows: Array<{ label: string; text: string }>
  }
  warnings: string[]
}
```

- [ ] **Step 2: Implement `liuyao` adapter**

Continue the file with a minimal adapter:

```ts
type LiuyaoSource = {
  originalHexagram: { name: string }
  changedHexagram?: { name: string }
  movingLines: number[]
  worldYao: number
  responseYao: number
}

const lineLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

const formatLine = (line: number): string => lineLabels[line - 1] ?? `${line}爻`

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const getLiuyaoSource = (value: unknown): LiuyaoSource | null => {
  if (!isRecord(value)) return null
  const { originalHexagram, changedHexagram, movingLines, worldYao, responseYao } = value
  if (!isRecord(originalHexagram) || typeof originalHexagram.name !== 'string') return null
  if (!Array.isArray(movingLines) || !movingLines.every((item) => typeof item === 'number')) return null
  if (typeof worldYao !== 'number' || typeof responseYao !== 'number') return null
  if (changedHexagram !== undefined && changedHexagram !== null && (!isRecord(changedHexagram) || typeof changedHexagram.name !== 'string')) {
    return null
  }
  return {
    originalHexagram: { name: originalHexagram.name },
    changedHexagram: isRecord(changedHexagram) && typeof changedHexagram.name === 'string' ? { name: changedHexagram.name } : undefined,
    movingLines,
    worldYao,
    responseYao,
  }
}

const buildGenericModel = (method: ConsultationMethod, report: ConsultationReport): SpecializedReportModel => ({
  method,
  verdict: {
    title: '当前判断',
    conclusion: report.summary.conclusion,
    confidence: report.summary.confidence,
  },
  resultCard: null,
  whyThisMatters: null,
  evidence: {
    title: '术数依据',
    items: report.divinationBasis.coreSignals,
    explanation: report.divinationBasis.explanation,
  },
  translation: {
    title: '白话解释',
    text: `${report.situation.currentState} ${report.situation.opportunity} 主要阻力是：${report.situation.obstacle}`,
  },
  actionLinks: report.divinationBasis.coreSignals.slice(0, 3).map((signal, index) => ({
    evidence: signal,
    plainLanguage: report.situation.hiddenFactors[index] ?? report.situation.currentState,
    action: report.actionPlan.immediate[index] ?? report.actionPlan.shortTerm[index] ?? report.actionPlan.immediate[0],
  })),
  timing: {
    title: '时间窗口',
    summary: report.timeline.thirtyDays,
    reasons: [],
    windows: [
      { label: '7 天', text: report.timeline.sevenDays },
      { label: '30 天', text: report.timeline.thirtyDays },
      { label: '90 天', text: report.timeline.ninetyDays },
    ],
  },
  warnings: report.riskWarnings,
})

const buildLiuyaoSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
): SpecializedReportModel => {
  const base = buildGenericModel('liuyao', report)
  const source = getLiuyaoSource(thread.divinationData)

  if (!source) return base

  return {
    ...base,
    resultCard: {
      title: '六爻卦象结果',
      items: [
        { label: '本卦', value: source.originalHexagram.name },
        { label: '变卦', value: source.changedHexagram?.name ?? '无变卦' },
        { label: '动爻', value: source.movingLines.map(formatLine).join('、') || '无动爻' },
        { label: '世爻', value: `${formatLine(source.worldYao)}持世` },
        { label: '应爻', value: `${formatLine(source.responseYao)}为应` },
      ],
    },
    whyThisMatters: {
      title: '为什么这样看',
      summary: '本次重点先看世应位置、动爻变化与当前主导力量。',
      reasons: [
        `世爻在${formatLine(source.worldYao)}，代表当前主动方或主观意志所在位置。`,
        `应爻在${formatLine(source.responseYao)}，代表外部回应或对位条件。`,
        source.movingLines.length > 0
          ? `本卦出现${source.movingLines.length}处动爻，说明局势仍在变化。`
          : '本卦没有动爻，说明当前趋势相对稳定。',
      ],
    },
    timing: {
      title: '为什么先看这个时间窗口',
      summary:
        source.movingLines.length > 0
          ? '先看 7 天与 30 天内的节奏变化，再决定是否继续推进。'
          : '先看 30 天内的稳定趋势，再决定是否调整长期期待。',
      reasons:
        source.movingLines.length > 0
          ? [
              '短期先看 7 天，是为了观察第一轮变化是否出现。',
              '30 天用于观察外部回应、节奏和资源条件是否成形。',
              '90 天是中期复盘节点，用来判断是否值得继续投入。',
            ]
          : [
              '先看 30 天，是为了确认局势是否保持当前稳定状态。',
              '接着看 90 天，用来观察外部回应与节奏是否逐步成形。',
              '如果 90 天内仍无明显变化，就要重新评估投入价值。',
            ],
      windows: [
        { label: '7 天', text: report.timeline.sevenDays },
        { label: '30 天', text: report.timeline.thirtyDays },
        { label: '90 天', text: report.timeline.ninetyDays },
      ],
    },
  }
}

export const buildSpecializedReportModel = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
): SpecializedReportModel => {
  if (thread.recommendation.method === 'liuyao' && report.divinationBasis.method === 'liuyao') {
    return buildLiuyaoSpecializedReport(thread, report)
  }

  return buildGenericModel(report.divinationBasis.method, report)
}
```

- [ ] **Step 3: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/specializedReport.ts src/consultation/specializedReport.test.ts
git commit -m "feat: add specialized report skeleton"
```

---

### Task 3: Migrate Report Page to the Fixed Skeleton

**Files:**
- Modify: `src/consultation/ReportPage.tsx`
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add RED tests for fixed skeleton rendering**

In `src/consultation/ReportPage.test.tsx`, add assertions to the unlocked test:

```ts
expect(markup).toContain('为什么这样看')
expect(markup).toContain('为什么先看这个时间窗口')
expect(markup).toContain('六爻卦象结果')
```

and add a locked test that checks:

```ts
expect(markup).not.toContain('六爻卦象结果')
expect(markup).not.toContain('为什么这样看')
```

If those assertions already exist, keep them and make sure they target the new rendering path, not the old direct-reading path.

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: FAIL after you remove the old rendering logic and before wiring the new model.

- [ ] **Step 3: Migrate page rendering to `buildSpecializedReportModel`**

In `src/consultation/ReportPage.tsx`:

- Import `buildSpecializedReportModel` from `./specializedReport`
- Remove the local `LiuyaoSource` type and `getLiuyaoSource` helper
- Replace:

```ts
const liuyaoSource = getLiuyaoSource(thread)
const reading = buildReportReadingModel(report, liuyaoSource)
```

with:

```ts
const specializedReport = buildSpecializedReportModel(thread, report)
```

- Rewrite the unlocked rendering to use:
  - `specializedReport.verdict`
  - `specializedReport.resultCard`
  - `specializedReport.whyThisMatters`
  - `specializedReport.evidence`
  - `specializedReport.translation`
  - `specializedReport.actionLinks`
  - `specializedReport.timing`
  - `specializedReport.warnings`

Keep the locked branch using only the free report and current paywall section.

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts src/consultation/ReportPage.test.tsx
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/ReportPage.tsx src/consultation/ReportPage.test.tsx
git commit -m "feat: render reports from specialized skeleton"
```

---

### Task 4: Make `reportReading` a Thin Compatibility Layer

**Files:**
- Modify: `src/consultation/reportReading.ts`
- Modify: `src/consultation/reportReading.test.ts`

- [ ] **Step 1: Decide compatibility direction**

Keep `reportReading.ts` as a compatibility helper for now instead of deleting it, because other tests and current v1/v2 behavior still depend on it.

- [ ] **Step 2: Reduce it to a delegate wrapper**

At the top of `src/consultation/reportReading.ts`, import:

```ts
import { buildSpecializedReportModel } from './specializedReport'
import type { ConsultationThread } from './types'
```

Then replace the `liuyao` specialization construction path so `buildReportReadingModel` simply adapts from the new skeleton rather than being the primary source of truth.

Minimal approach:

- Keep the existing `ReportReadingModel` export for compatibility.
- Use `buildSpecializedReportModel()` internally when enough `thread`/`divinationData` context is available, or keep the current tests scoped until later migration.

If simplifying fully is too intrusive for this phase, keep `reportReading.ts` stable and document it as legacy compatibility in a comment. The key is that `ReportPage` no longer relies on it as the primary rendering protocol.

- [ ] **Step 3: Run full specialized tests**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts src/consultation/reportReading.test.ts src/consultation/ReportPage.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/reportReading.ts src/consultation/reportReading.test.ts
git commit -m "refactor: keep report reading as compatibility wrapper"
```

---

## Self-Review Notes

- Spec coverage: The plan covers the new skeleton protocol, the `liuyao` adapter, and page migration to the protocol.
- Placeholder scan: No `TBD` or “implement later” placeholders remain.
- Type consistency: `SpecializedReportModel`, `resultCard`, `whyThisMatters`, `timing`, and `warnings` are named consistently across tasks.
