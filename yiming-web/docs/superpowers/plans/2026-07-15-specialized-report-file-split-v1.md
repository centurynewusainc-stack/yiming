# Specialized Report File Split V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the growing `specializedReport.ts` protocol layer into focused files without changing behavior, while keeping `ReportPage` and `reportReading` dependent only on a single entrypoint.

**Architecture:** Move protocol types, shared helpers, and each method adapter into separate files under `src/consultation/specializedReport/`, then expose a single public API through `index.ts`. Keep behavior stable by locking existing tests first, then updating imports to the new entrypoint while preserving output contracts.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, current specialized report system in `src/consultation/specializedReport.ts` and consumers in `src/consultation/ReportPage.tsx` / `src/consultation/reportReading.ts`.

---

## File Structure

Create:

- `src/consultation/specializedReport/types.ts`
- `src/consultation/specializedReport/helpers.ts`
- `src/consultation/specializedReport/liuyao.ts`
- `src/consultation/specializedReport/bazi.ts`
- `src/consultation/specializedReport/qimen.ts`
- `src/consultation/specializedReport/index.ts`

Modify:

- `src/consultation/specializedReport.ts` (temporary compatibility re-export or removal strategy)
- `src/consultation/reportReading.ts`
- `src/consultation/ReportPage.tsx`
- Existing tests under `src/consultation/` only if import paths need updating

## Scope Boundary

This plan does not:

- Change `SpecializedReportModel` shape
- Change `ReportPage` UI behavior
- Add new methods
- Change share page or payment/account flows

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/reportReading.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Import-Boundary Guard Tests

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add a parity/import guard test**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
import * as specializedReport from './specializedReport'

it('keeps the specialized report entrypoint exporting the public builder', () => {
  expect(typeof specializedReport.buildSpecializedReportModel).toBe('function')
})
```

If the file already imports `buildSpecializedReportModel` directly, keep that import and add the namespace import additionally.

- [ ] **Step 2: Run tests before refactor**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: PASS. This is a characterization/parity guard, not a red behavior test.

- [ ] **Step 3: Commit**

Commit after Task 2 if you prefer fewer tiny commits; otherwise treat this as a guard-only step.

---

### Task 2: Extract Types and Helpers

**Files:**
- Create: `src/consultation/specializedReport/types.ts`
- Create: `src/consultation/specializedReport/helpers.ts`
- Modify: `src/consultation/specializedReport.ts`

- [ ] **Step 1: Move protocol and source types**

Create `src/consultation/specializedReport/types.ts` with the exact extracted definitions from the current file:

```ts
import type { ConsultationMethod } from '../types'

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

export type LiuyaoSource = {
  originalHexagram: { name: string }
  changedHexagram?: { name: string }
  movingLines: number[]
  worldYao: number
  responseYao: number
}

export type BaziSource = {
  gender: '男' | '女'
  zodiacAnimal: string
  constellation: string
  fourPillars: {
    year: { stem: string; branch: string }
    month: { stem: string; branch: string }
    day: { stem: string; branch: string }
    hour: { stem: string; branch: string }
  }
  wuxingAnalysis: Record<string, number>
  keyPoints: string[]
}

export type QimenSource = {
  dutyChief: string
  dutyDoor: string
  palaces: Array<{
    position: number
    name: string
    direction: string
    earthStem: string
    heavenStem: string
    star: string
    door: string
    deity: string
    isCenter: boolean
  }>
  keyPoints: string[]
}
```

- [ ] **Step 2: Move shared helpers**

Create `src/consultation/specializedReport/helpers.ts` with the current helper implementations:

```ts
import type { ConsultationReport } from '../types'
import type { SpecializedReportModel } from './types'

export const lineLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const
export const sentenceEndPattern = /[。！？]$/
export const isValidLine = (line: number): boolean => Number.isInteger(line) && line >= 1 && line <= 6
export const formatLine = (line: number): string => lineLabels[line - 1] ?? `${line}爻`
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
export const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0

export const formatSentence = (text: string): string => {
  const normalized = text.trim()
  if (!normalized) return ''
  return sentenceEndPattern.test(normalized) ? normalized : `${normalized}。`
}

export const joinSentences = (parts: string[]): string =>
  parts.map(formatSentence).filter(Boolean).join(' ')

export const createResultCard = (
  title: string,
  items: Array<{ label: string; value: string }>,
): NonNullable<SpecializedReportModel['resultCard']> => ({ title, items })

export const createWhyThisMatters = (
  title: string,
  summary: string,
  reasons: string[],
): NonNullable<SpecializedReportModel['whyThisMatters']> => ({ title, summary, reasons })

export const createTimingSection = (
  title: string,
  summary: string,
  reasons: string[],
  windows: Array<{ label: string; text: string }>,
): SpecializedReportModel['timing'] => ({ title, summary, reasons, windows })

export const createActionLink = (
  evidence: string,
  plainLanguage: string,
  action: string,
): SpecializedReportModel['actionLinks'][number] => ({ evidence, plainLanguage, action })

export const getPrimaryAction = (report: ConsultationReport, index: number): string =>
  report.actionPlan.immediate[index] ??
  report.actionPlan.shortTerm[index] ??
  report.actionPlan.immediate[0] ??
  report.actionPlan.shortTerm[0] ??
  '先观察当前变化。'
```

- [ ] **Step 3: Update `specializedReport.ts` imports only**

Modify `src/consultation/specializedReport.ts` to import the moved types/helpers and remove their inline definitions. Do not split method adapters yet.

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/specializedReport.ts src/consultation/specializedReport/types.ts src/consultation/specializedReport/helpers.ts src/consultation/specializedReport.test.ts
git commit -m "refactor: extract specialized report types and helpers"
```

---

### Task 3: Split Method Adapters Into Dedicated Files

**Files:**
- Create: `src/consultation/specializedReport/liuyao.ts`
- Create: `src/consultation/specializedReport/bazi.ts`
- Create: `src/consultation/specializedReport/qimen.ts`
- Create: `src/consultation/specializedReport/index.ts`
- Modify: `src/consultation/specializedReport.ts`

- [ ] **Step 1: Create `liuyao.ts`**

Move the following from `specializedReport.ts` into `src/consultation/specializedReport/liuyao.ts`:

- `getLiuyaoSource`
- `buildLiuyaoSpecializedReport`
- any liuyao-specific local reasoning helpers

Export `buildLiuyaoSpecializedReport`.

- [ ] **Step 2: Create `bazi.ts`**

Move the following into `src/consultation/specializedReport/bazi.ts`:

- `getBaziSource`
- `getDominantWuxing`
- `buildBaziSpecializedReport`

Export `buildBaziSpecializedReport`.

- [ ] **Step 3: Create `qimen.ts`**

Move the following into `src/consultation/specializedReport/qimen.ts`:

- `getQimenSource`
- `buildQimenSpecializedReport`

Export `buildQimenSpecializedReport`.

- [ ] **Step 4: Create `index.ts` as the new entrypoint**

Create `src/consultation/specializedReport/index.ts` with:

```ts
import type { ConsultationReport, ConsultationThread } from '../types'
import type { ConsultationMethod } from '../types'
import { createActionLink, createResultCard, createTimingSection, createWhyThisMatters, getPrimaryAction, isRecord, joinSentences } from './helpers'
import type { SpecializedReportModel } from './types'
import { buildLiuyaoSpecializedReport } from './liuyao'
import { buildBaziSpecializedReport } from './bazi'
import { buildQimenSpecializedReport } from './qimen'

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
    text: joinSentences([
      report.situation.currentState,
      report.situation.opportunity,
      report.situation.obstacle ? `主要阻力是：${report.situation.obstacle}` : '',
    ]),
  },
  actionLinks: report.divinationBasis.coreSignals.slice(0, 3).map((signal, index) =>
    createActionLink(signal, report.situation.hiddenFactors[index] ?? report.situation.currentState, getPrimaryAction(report, index)),
  ),
  timing: createTimingSection('时间窗口', report.timeline.thirtyDays, [], [
    { label: '7 天', text: report.timeline.sevenDays },
    { label: '30 天', text: report.timeline.thirtyDays },
    { label: '90 天', text: report.timeline.ninetyDays },
  ]),
  warnings: report.riskWarnings,
})

export const buildSpecializedReportModel = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
): SpecializedReportModel => {
  if (thread.recommendation.method === 'liuyao' && report.divinationBasis.method === 'liuyao') {
    return buildLiuyaoSpecializedReport(thread, report, buildGenericModel)
  }

  if (thread.recommendation.method === 'bazi' && report.divinationBasis.method === 'bazi') {
    return buildBaziSpecializedReport(thread, report, buildGenericModel)
  }

  if (thread.recommendation.method === 'qimen' && report.divinationBasis.method === 'qimen') {
    return buildQimenSpecializedReport(thread, report, buildGenericModel)
  }

  return buildGenericModel(report.divinationBasis.method, report)
}

export type { SpecializedReportModel } from './types'
```

If the adapter functions need a `buildGenericModel` callback parameter, add it in each method file to avoid circular imports.

- [ ] **Step 5: Convert `specializedReport.ts` into a shim**

Replace the body of `src/consultation/specializedReport.ts` with:

```ts
export { buildSpecializedReportModel } from './specializedReport/index'
export type { SpecializedReportModel } from './specializedReport/index'
```

This keeps old import paths working during the transition.

- [ ] **Step 6: Run tests and build**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts src/consultation/reportReading.test.ts src/consultation/ReportPage.test.tsx
npm run build
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/consultation/specializedReport.ts src/consultation/specializedReport/index.ts src/consultation/specializedReport/liuyao.ts src/consultation/specializedReport/bazi.ts src/consultation/specializedReport/qimen.ts
git commit -m "refactor: split specialized report adapters"
```

---

### Task 4: Centralize Method Prompt Instructions and Verify Parity

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`
- Modify: `src/consultation/reportReading.ts` only if import path changes are needed

- [ ] **Step 1: Add/keep a method-isolation parity guard**

Ensure `src/consultation/prompt.test.ts` still asserts:

- `liuyao` prompt contains `本卦` but not `说明当前命理重心`
- `bazi` prompt contains `说明当前命理重心` but not `说明当前局势重心`
- `qimen` prompt contains `说明当前局势重心` but not `说明当前命理重心`

If any are missing, add them.

- [ ] **Step 2: Replace scattered prompt blocks with a map**

In `src/consultation/prompt.ts`, replace the three conditional blocks with:

```ts
const METHOD_PROMPT_INSTRUCTIONS: Partial<Record<ConsultationMethod, string>> = {
  liuyao: `...preserve exact current liuyao wording...`,
  bazi: `...preserve exact current bazi wording...`,
  qimen: `...preserve exact current qimen wording...`,
}
```

Then use:

```ts
const methodSpecificInstructions = METHOD_PROMPT_INSTRUCTIONS[method] ?? ''
```

and interpolate only `${methodSpecificInstructions}` in the prompt body.

- [ ] **Step 3: Run tests and build**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "refactor: centralize method prompt instructions"
```

---

## Self-Review Notes

- Spec coverage: The plan covers both the file split and the prompt-template centralization.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `SpecializedReportModel` stays in `types.ts`, helpers in `helpers.ts`, method adapters in their own files, and `index.ts` is the sole protocol entrypoint.
