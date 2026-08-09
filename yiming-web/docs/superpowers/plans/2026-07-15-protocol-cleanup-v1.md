# Protocol Cleanup V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce duplication across `liuyao` / `bazi` / `qimen` adapters and centralize method-specific prompt instructions while preserving current report behavior.

**Architecture:** Keep `specializedReport.ts` as the primary protocol layer and `reportReading.ts` as the compatibility layer. Extract shared section builders in `specializedReport.ts`, then replace scattered prompt condition blocks with a method-instruction map so future methods can plug into the same scaffolding without copy-paste growth.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, current specialized report protocol in `src/consultation/specializedReport.ts`, prompt builder in `src/consultation/prompt.ts`.

---

## File Structure

- Modify: `src/consultation/specializedReport.ts`
  - Extract reusable section helper builders.
- Modify: `src/consultation/specializedReport.test.ts`
  - Lock helper-driven parity with current adapter output.
- Modify: `src/consultation/prompt.ts`
  - Centralize method-specific prompt instructions.
- Modify: `src/consultation/prompt.test.ts`
  - Verify centralized instructions preserve method behavior and non-leakage.
- Optional small touch: `src/consultation/reportReading.ts`
  - Only if helper extraction requires updated imports or comments; avoid changing behavior.

## Scope Boundary

This plan does not:

- Add new methods
- Change `ReportPage` layout
- Change share page or mobile CTA behavior
- Change storage or account/payment logic
- Alter the meaning of existing specialized report sections

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Tests for Shared Section Helpers

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add RED test for helper parity**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('reuses shared helper structure without changing liuyao section shape', () => {
  const model = buildSpecializedReportModel(thread, report)

  expect(model.resultCard).toEqual(
    expect.objectContaining({
      title: '六爻卦象结果',
      items: expect.arrayContaining([
        expect.objectContaining({ label: '本卦', value: '乾为天' }),
        expect.objectContaining({ label: '应爻', value: '上爻为应' }),
      ]),
    }),
  )

  expect(model.whyThisMatters).toEqual(
    expect.objectContaining({
      title: '为什么这样看',
      reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
    }),
  )

  expect(model.timing).toEqual(
    expect.objectContaining({
      title: '为什么先看这个时间窗口',
      windows: expect.arrayContaining([
        expect.objectContaining({ label: '7 天' }),
        expect.objectContaining({ label: '30 天' }),
      ]),
    }),
  )
})
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: FAIL because helper functions do not exist yet and the implementation has not been refactored.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Extract Shared Specialized-Section Helpers

**Files:**
- Modify: `src/consultation/specializedReport.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add helper builders**

At the top-level utility section in `src/consultation/specializedReport.ts`, add:

```ts
const createResultCard = (
  title: string,
  items: Array<{ label: string; value: string }>,
): NonNullable<SpecializedReportModel['resultCard']> => ({
  title,
  items,
})

const createWhyThisMatters = (
  title: string,
  summary: string,
  reasons: string[],
): NonNullable<SpecializedReportModel['whyThisMatters']> => ({
  title,
  summary,
  reasons,
})

const createTimingSection = (
  title: string,
  summary: string,
  reasons: string[],
  windows: Array<{ label: string; text: string }>,
): SpecializedReportModel['timing'] => ({
  title,
  summary,
  reasons,
  windows,
})

const createActionLink = (
  evidence: string,
  plainLanguage: string,
  action: string,
): SpecializedReportModel['actionLinks'][number] => ({
  evidence,
  plainLanguage,
  action,
})
```

- [ ] **Step 2: Refactor existing adapters to use helpers**

In `buildLiuyaoSpecializedReport`, `buildBaziSpecializedReport`, and `buildQimenSpecializedReport`, replace inline object literals for:

- `resultCard`
- `whyThisMatters`
- `timing`
- each `actionLinks` entry

with the new helper functions. Preserve existing strings and values exactly.

Example transformation pattern:

```ts
resultCard: createResultCard('六爻卦象结果', [ ... ])
```

and

```ts
actionLinks: [
  createActionLink(...),
  createActionLink(...),
  createActionLink(...),
]
```

- [ ] **Step 3: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
npm run build
```

Expected: PASS with no behavior changes.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/specializedReport.ts src/consultation/specializedReport.test.ts
git commit -m "refactor: extract specialized report section helpers"
```

---

### Task 3: Centralize Method-Specific Prompt Instructions

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add RED test for centralized method instructions**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('keeps method-specific instructions isolated by method after refactor', () => {
  const liuyaoPrompt = buildConsultationReportPrompt(
    {
      category: 'relationship',
      question: '我该主动联系吗？',
      background: '分开两周，偶尔联系。',
      focusAreas: ['行动建议'],
    },
    'liuyao',
    { originalHexagram: '乾为天' },
  )

  const baziPrompt = buildConsultationReportPrompt(
    {
      category: 'career',
      question: '未来几年适合继续深耕当前方向吗？',
      background: '想判断长期发展。',
      focusAreas: ['长期发展'],
    },
    'bazi',
    { fourPillars: 'mock' },
  )

  const qimenPrompt = buildConsultationReportPrompt(
    {
      category: 'career',
      question: '现在适合推进这个合作吗？',
      background: '我想判断时机和策略。',
      focusAreas: ['行动建议'],
    },
    'qimen',
    { chart: 'mock' },
  )

  expect(liuyaoPrompt).toContain('本卦')
  expect(liuyaoPrompt).not.toContain('说明当前命理重心')
  expect(baziPrompt).toContain('说明当前命理重心')
  expect(baziPrompt).not.toContain('说明当前局势重心')
  expect(qimenPrompt).toContain('说明当前局势重心')
  expect(qimenPrompt).not.toContain('说明当前命理重心')
})
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL only if the refactor changes behavior incorrectly. If it already passes before refactor, keep it as a guard and proceed.

- [ ] **Step 3: Refactor prompt instructions to a map/builder**

In `src/consultation/prompt.ts`, replace the three scattered conditional blocks with a centralized structure:

```ts
const METHOD_PROMPT_INSTRUCTIONS: Partial<Record<ConsultationMethod, string>> = {
  liuyao: `...existing liuyao lines...`,
  bazi: `...existing bazi lines...`,
  qimen: `...existing qimen lines...`,
}
```

Then derive:

```ts
const methodSpecificInstructions = METHOD_PROMPT_INSTRUCTIONS[method] ?? ''
```

and interpolate only `${methodSpecificInstructions}` in the prompt body.

Preserve the exact wording of the current three specialized blocks.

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
git commit -m "refactor: centralize method prompt instructions"
```

---

### Task 4: Verify Behavior Parity After Cleanup

**Files:**
- Modify: `src/consultation/ReportPage.test.tsx` only if parity gaps need explicit locking

- [ ] **Step 1: Add parity guard assertions if missing**

Ensure `ReportPage.test.tsx` has one assertion each for:

- unlocked `liuyao` still shows `六爻卦象结果`
- unlocked `bazi` still shows `八字命理重点`
- unlocked `qimen` still shows `奇门局势重点`
- locked threads still hide specialized sections

Only add assertions if any are currently missing.

- [ ] **Step 2: Run final targeted verification**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx
npm run build
```

Expected: PASS with no behavior changes.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/ReportPage.test.tsx
git commit -m "test: lock specialized report behavior parity"
```

---

## Self-Review Notes

- Spec coverage: The plan covers both repeated adapter structure and scattered method-specific prompt constraints.
- Placeholder scan: No `TBD` or implicit “implement later” steps remain.
- Type consistency: `createResultCard`, `createWhyThisMatters`, `createTimingSection`, and `createActionLink` map directly to `SpecializedReportModel` sections and are referenced consistently.
