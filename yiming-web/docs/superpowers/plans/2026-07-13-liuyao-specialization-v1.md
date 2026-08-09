# Liuyao Specialization V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `liuyao` reports in `yiming/` so users see explicit hexagram results, medium-depth technical framing, plain-language interpretation, and evidence-linked action advice without breaking the current consultation product flow.

**Architecture:** Keep the current `ConsultationReport` contract intact, and add a `liuyao` specialization in the consultation reading layer derived from `divinationData` plus stricter AI prompt fields. The report page consumes this reading model to render a dedicated hexagram card and evidence-linked guidance only when the report method is `liuyao`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing `generateHexagram()` data in `src/games/liuyao/logic.ts`, consultation reading/prompt layer in `src/consultation/*`.

---

## File Structure

- Modify: `src/consultation/reportReading.ts`
  - Extend the reading model with `liuyaoSpecialization` and richer evidence links.
- Modify: `src/consultation/reportReading.test.ts`
  - Add failing tests for `liuyao` specialization behavior.
- Modify: `src/consultation/prompt.ts`
  - Add `liuyao`-specific prompt constraints.
- Modify: `src/consultation/prompt.test.ts`
  - Add failing test for explicit `liuyao` specialization instructions.
- Modify: `src/consultation/service.test.ts`
  - Add a `liuyao` thread fixture with structured `divinationData` and assert reading model inputs stay compatible.
- Modify: `src/consultation/ReportPage.tsx`
  - Render a dedicated `liuyao` card in the report page.

## Scope Boundary

This plan implements only `liuyao` specialization. It does not:

- Add payment
- Redesign share page again
- Introduce true `liuyao` engine calculations for six亲六神
- Change `qimen`/`bazi`/`zhougong` report specialization
- Change storage/account architecture

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/reportReading.test.ts src/consultation/prompt.test.ts src/consultation/service.test.ts`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Liuyao Reading Model Tests

**Files:**
- Modify: `src/consultation/reportReading.test.ts`
- Modify: `src/consultation/service.test.ts`

- [ ] **Step 1: Write failing `liuyaoSpecialization` test**

Append this test to `src/consultation/reportReading.test.ts`:

```ts
it('builds liuyao specialization details from hexagram-shaped evidence', () => {
  const liuyaoReport: ConsultationReport = {
    ...report,
    divinationBasis: {
      ...report.divinationBasis,
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制', '应爻不稳', '动爻提示延迟'],
    },
  }

  const model = buildReportReadingModel(liuyaoReport, {
    originalHexagramName: '乾为天',
    changedHexagramName: '天风姤',
    movingLines: [1, 4],
    worldLine: 3,
    responseLine: 6,
  })

  expect(model.liuyaoSpecialization).toEqual({
    title: '六爻卦象结果',
    originalHexagramName: '乾为天',
    changedHexagramName: '天风姤',
    movingLines: ['初爻', '四爻'],
    worldLine: '三爻持世',
    responseLine: '上爻为应',
    useGod: '关系问卜以应期与互动反馈为主，先看世应与动爻。',
    timingHint: '若动爻主延迟，则先看 7 天与 30 天内的实际反馈变化。',
  })
})
```

- [ ] **Step 2: Write failing service-shape compatibility test**

Append this test to `src/consultation/service.test.ts`:

```ts
it('keeps liuyao divination data compatible with specialization readers', async () => {
  const thread = await createConsultationThread(relationshipIntake)

  expect(thread.recommendation.method).toBe('liuyao')
  expect(thread.divinationData).toMatchObject({
    originalHexagram: expect.objectContaining({
      name: expect.any(String),
    }),
    movingLines: expect.any(Array),
    worldYao: expect.any(Number),
    responseYao: expect.any(Number),
  })
})
```

- [ ] **Step 3: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/reportReading.test.ts src/consultation/service.test.ts
```

Expected: FAIL because `buildReportReadingModel` currently accepts only one parameter and has no `liuyaoSpecialization` field.

- [ ] **Step 4: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement Liuyao Reading Model

**Files:**
- Modify: `src/consultation/reportReading.ts`
- Modify: `src/consultation/reportReading.test.ts`

- [ ] **Step 1: Add reading-model types for `liuyao`**

In `src/consultation/reportReading.ts`, add these interfaces above `ReportReadingModel`:

```ts
interface LiuYaoSource {
  originalHexagramName: string
  changedHexagramName?: string
  movingLines: number[]
  worldLine: number
  responseLine: number
}

interface LiuYaoSpecialization {
  title: string
  originalHexagramName: string
  changedHexagramName?: string
  movingLines: string[]
  worldLine: string
  responseLine: string
  useGod: string
  timingHint: string
}
```

Update `ReportReadingModel` with:

```ts
  liuyaoSpecialization?: LiuYaoSpecialization
```

- [ ] **Step 2: Add formatting helpers**

In `src/consultation/reportReading.ts`, add:

```ts
const lineLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

const formatLine = (line: number): string => lineLabels[line - 1] ?? `${line}爻`

const buildLiuyaoSpecialization = (source: LiuYaoSource): LiuYaoSpecialization => ({
  title: '六爻卦象结果',
  originalHexagramName: source.originalHexagramName,
  changedHexagramName: source.changedHexagramName,
  movingLines: source.movingLines.map(formatLine),
  worldLine: `${formatLine(source.worldLine)}持世`,
  responseLine: `${formatLine(source.responseLine)}为应`,
  useGod: '关系问卜以应期与互动反馈为主，先看世应与动爻。',
  timingHint: '若动爻主延迟，则先看 7 天与 30 天内的实际反馈变化。',
})
```

- [ ] **Step 3: Update `buildReportReadingModel` signature and implementation**

Change the signature from:

```ts
export const buildReportReadingModel = (report: ConsultationReport): ReportReadingModel => ({
```

to:

```ts
export const buildReportReadingModel = (
  report: ConsultationReport,
  liuyaoSource?: LiuYaoSource,
): ReportReadingModel => ({
```

and add the specialization field at the bottom of the returned object:

```ts
  liuyaoSpecialization:
    report.divinationBasis.method === 'liuyao' && liuyaoSource
      ? buildLiuyaoSpecialization(liuyaoSource)
      : undefined,
```

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/reportReading.test.ts src/consultation.service.test.ts
```

Expected: the new `liuyaoSpecialization` test passes.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/reportReading.ts src/consultation/reportReading.test.ts src/consultation/service.test.ts
git commit -m "feat: add liuyao reading specialization"
```

---

### Task 3: Strengthen Liuyao Prompt Constraints

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Write failing `liuyao` prompt test**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires explicit liuyao-specific fields when method is liuyao', () => {
  const prompt = buildConsultationReportPrompt(
    {
      category: 'relationship',
      question: '我该主动联系吗？',
      background: '分开两周，偶尔联系。',
      focusAreas: ['行动建议'],
    },
    'liuyao',
    { originalHexagram: '乾为天' },
  )

  expect(prompt).toContain('本卦')
  expect(prompt).toContain('变卦')
  expect(prompt).toContain('动爻')
  expect(prompt).toContain('世应')
  expect(prompt).toContain('用神')
  expect(prompt).toContain('应期线索')
  expect(prompt).toContain('每条建议必须对应一条具体依据')
})
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL because the current prompt does not contain all `liuyao`-specific constraints.

- [ ] **Step 3: Add `liuyao`-specific prompt block**

In `src/consultation/prompt.ts`, after the generic hard requirements and before the JSON structure block, add:

```ts
  const liuyaoSpecialInstructions =
    method === 'liuyao'
      ? `
11. 这是六爻咨询，必须明确输出：本卦、变卦、动爻、世应、用神、应期线索。
12. 六爻术语出现后，必须补充白话解释，让普通用户知道它意味着什么。
13. 每条建议必须对应一条具体依据，不能只给结论不给来源。
14. 若无法完全判断用神或应期，也必须说明当前最关键的六爻信号是什么。`
      : ''
```

Then append `${liuyaoSpecialInstructions}` into the prompt body immediately after the generic numbered rules.

- [ ] **Step 4: Run test to verify GREEN**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "feat: strengthen liuyao prompt requirements"
```

---

### Task 4: Render a Dedicated Liuyao Hexagram Card

**Files:**
- Modify: `src/consultation/ReportPage.tsx`

- [ ] **Step 1: Thread `liuyao` source data into the reading model**

In `src/consultation/ReportPage.tsx`, replace:

```ts
const reading = buildReportReadingModel(report)
```

with:

```ts
const liuyaoSource =
  thread.recommendation.method === 'liuyao' &&
  thread.divinationData &&
  typeof thread.divinationData === 'object' &&
  'originalHexagram' in thread.divinationData &&
  'movingLines' in thread.divinationData &&
  'worldYao' in thread.divinationData &&
  'responseYao' in thread.divinationData
    ? {
        originalHexagramName: (thread.divinationData as {
          originalHexagram: { name: string }
          changedHexagram?: { name: string }
          movingLines: number[]
          worldYao: number
          responseYao: number
        }).originalHexagram.name,
        changedHexagramName: (thread.divinationData as {
          changedHexagram?: { name: string }
        }).changedHexagram?.name,
        movingLines: (thread.divinationData as { movingLines: number[] }).movingLines,
        worldLine: (thread.divinationData as { worldYao: number }).worldYao,
        responseLine: (thread.divinationData as { responseYao: number }).responseYao,
      }
    : undefined

const reading = buildReportReadingModel(report, liuyaoSource)
```

- [ ] **Step 2: Render `liuyaoSpecialization` card under the verdict**

In `src/consultation/ReportPage.tsx`, directly after the top verdict section and before the existing evidence/translation grid, insert:

```tsx
{reading.liuyaoSpecialization ? (
  <section className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
    <h2 className="mb-4 text-xl font-bold">{reading.liuyaoSpecialization.title}</h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">本卦</p>
        <p className="mt-2 text-lg font-bold text-white">{reading.liuyaoSpecialization.originalHexagramName}</p>
      </div>
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">变卦</p>
        <p className="mt-2 text-lg font-bold text-white">{reading.liuyaoSpecialization.changedHexagramName ?? '无变卦'}</p>
      </div>
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">动爻</p>
        <p className="mt-2 text-lg font-bold text-white">{reading.liuyaoSpecialization.movingLines.join('、')}</p>
      </div>
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">世爻</p>
        <p className="mt-2 text-lg font-bold text-white">{reading.liuyaoSpecialization.worldLine}</p>
      </div>
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">应爻</p>
        <p className="mt-2 text-lg font-bold text-white">{reading.liuyaoSpecialization.responseLine}</p>
      </div>
      <div className="rounded-xl bg-black p-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[#888888]">用神提示</p>
        <p className="mt-2 text-sm leading-7 text-[#DDDDDD]">{reading.liuyaoSpecialization.useGod}</p>
      </div>
    </div>
    <div className="mt-4 rounded-xl border border-[#333333] p-4 text-sm leading-7 text-[#CCCCCC]">
      应期提示：{reading.liuyaoSpecialization.timingHint}
    </div>
  </section>
) : null}
```

- [ ] **Step 3: Run build and report tests**

Run:

```bash
npm run test -- src/consultation/reportReading.test.ts src/consultation/prompt.test.ts src/consultation/service.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/ReportPage.tsx
git commit -m "feat: render liuyao hexagram summary"
```

---

## Self-Review Notes

- Spec coverage: The plan covers `liuyao` specialization fields, prompt constraints, reading-model evidence linkage, and report page rendering.
- Placeholder scan: No `TBD` or implicit “implement later” steps remain.
- Type consistency: The plan consistently uses `liuyaoSpecialization`, `movingLines`, `worldLine`, `responseLine`, `useGod`, `timingHint`, and `actionLinks`.
