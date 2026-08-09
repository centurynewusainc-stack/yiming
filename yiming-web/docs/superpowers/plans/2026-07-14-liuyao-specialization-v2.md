# Liuyao Specialization V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `liuyao` specialization from single-line hints to explainable `useGod` and `timing` modules so users can understand why the report emphasizes certain signals and time windows.

**Architecture:** Keep the existing `ConsultationReport` and `liuyao` v1 specialization compatible, but enrich the reading model with derived `useGodSummary`, `useGodReasoning`, and `timingReasoning`. Use local deterministic rules from hexagram shape to generate stable reasoning skeletons, and keep prompt constraints aligned so AI can reinforce the same structure without requiring new JSON fields.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing `generateHexagram()` output in `src/games/liuyao/logic.ts`, consultation reading/prompt layer in `src/consultation/*`.

---

## File Structure

- Modify: `src/consultation/reportReading.ts`
  - Extend `LiuYaoSpecialization` with summary/reasoning fields.
- Modify: `src/consultation/reportReading.test.ts`
  - Add failing tests for `useGodSummary`, `useGodReasoning`, and `timingReasoning`.
- Modify: `src/consultation/prompt.ts`
  - Strengthen `liuyao` prompt requirements for explainable `useGod` and timing output within the existing JSON schema.
- Modify: `src/consultation/prompt.test.ts`
  - Add failing test for new explanation-oriented prompt rules.
- Modify: `src/consultation/ReportPage.tsx`
  - Render “为什么这样看” and “为什么先看这个时间窗口” sections.
- Modify: `src/consultation/ReportPage.test.tsx`
  - Verify locked/unlocked rendering boundaries still hold when the new sections are introduced.

## Scope Boundary

This plan does not:

- Add real `用神` calculation engines
- Add full `六亲六神` inference
- Change non-`liuyao` report structures
- Redesign share page again
- Add payment or account features

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/reportReading.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Tests for Explainable Liuyao Reasoning

**Files:**
- Modify: `src/consultation/reportReading.test.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add reading-model RED test**

Append this test to `src/consultation/reportReading.test.ts`:

```ts
it('builds explainable use-god and timing reasoning for liuyao specialization', () => {
  const model = buildReportReadingModel(report, {
    originalHexagramName: '乾为天',
    changedHexagramName: '天风姤',
    movingLines: [1, 4],
    worldLine: 3,
    responseLine: 6,
  })

  expect(model.liuyaoSpecialization).toEqual(
    expect.objectContaining({
      useGodSummary: expect.any(String),
      useGodReasoning: expect.arrayContaining([expect.any(String)]),
      timingHint: expect.any(String),
      timingReasoning: expect.arrayContaining([expect.any(String)]),
    }),
  )
  expect(model.liuyaoSpecialization?.useGodReasoning).toHaveLength(3)
  expect(model.liuyaoSpecialization?.timingReasoning).toHaveLength(3)
})
```

- [ ] **Step 2: Add prompt RED test**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires liuyao prompts to explain why use-god and timing are emphasized', () => {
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

  expect(prompt).toContain('为什么重点看这个信号')
  expect(prompt).toContain('为什么先看这个时间窗口')
})
```

- [ ] **Step 3: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/reportReading.test.ts src/consultation/prompt.test.ts
```

Expected: FAIL because `liuyaoSpecialization` currently lacks the new reasoning fields and the prompt does not contain the new explanation constraints.

- [ ] **Step 4: Commit**

Commit after Task 2 turns these tests green.

---

### Task 2: Implement Explainable Liuyao Reasoning Fields

**Files:**
- Modify: `src/consultation/reportReading.ts`
- Modify: `src/consultation/reportReading.test.ts`

- [ ] **Step 1: Extend `LiuYaoSpecialization`**

In `src/consultation/reportReading.ts`, replace:

```ts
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

with:

```ts
interface LiuYaoSpecialization {
  title: string
  originalHexagramName: string
  changedHexagramName?: string
  movingLines: string[]
  worldLine: string
  responseLine: string
  useGodSummary: string
  useGodReasoning: string[]
  timingHint: string
  timingReasoning: string[]
}
```

- [ ] **Step 2: Add deterministic reasoning helpers**

Add these helpers in `src/consultation/reportReading.ts` above `buildLiuyaoSpecialization`:

```ts
const buildUseGodReasoning = (source: LiuYaoSource): { summary: string; reasoning: string[] } => {
  const movingCount = source.movingLines.length

  return {
    summary: '本次重点先看世应位置、动爻变化与当前主导力量。',
    reasoning: [
      `世爻在${formatLine(source.worldLine)}，代表当前主动方或主观意志所在位置，需要先看这股力量是否稳定。`,
      `应爻在${formatLine(source.responseLine)}，代表外部回应或对位条件，世应之间的距离与状态决定了事情是否容易顺畅推进。`,
      movingCount > 0
        ? `本卦出现${movingCount}处动爻，说明局势并非静止，更适合观察变化过程而不是立刻下最终结论。`
        : '本卦没有动爻，说明当前趋势相对稳定，更需要关注既有格局而不是短期波动。',
    ],
  }
}

const buildTimingReasoning = (source: LiuYaoSource): { hint: string; reasoning: string[] } => {
  const movingCount = source.movingLines.length

  return {
    hint:
      movingCount > 0
        ? '先看 7 天与 30 天内的节奏变化，再决定是否继续推进。'
        : '先看 30 天内的稳定趋势，再决定是否调整长期期待。',
    reasoning: [
      movingCount > 0
        ? '短期先看 7 天，是为了观察动爻引发的第一轮变化是否出现。'
        : '短期先看 7 天，主要用于确认局势是否保持当前稳定状态。',
      '30 天用于观察外部回应、节奏和资源条件是否开始成形。',
      '90 天是中期复盘节点，用来判断这件事是否值得继续投入或需要及时换路。',
    ],
  }
}
```

- [ ] **Step 3: Update specialization builder**

Replace the current `buildLiuyaoSpecialization` return body with:

```ts
  const useGod = buildUseGodReasoning(source)
  const timing = buildTimingReasoning(source)

  return {
    title: '六爻卦象结果',
    originalHexagramName: source.originalHexagramName,
    changedHexagramName: source.changedHexagramName,
    movingLines: source.movingLines.map(formatLine),
    worldLine: `${formatLine(source.worldLine)}持世`,
    responseLine: `${formatLine(source.responseLine)}为应`,
    useGodSummary: useGod.summary,
    useGodReasoning: useGod.reasoning,
    timingHint: timing.hint,
    timingReasoning: timing.reasoning,
  }
```

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/reportReading.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/reportReading.ts src/consultation/reportReading.test.ts
git commit -m "feat: add explainable liuyao reasoning"
```

---

### Task 3: Strengthen Liuyao Prompt for Explainable Reasoning

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add explanation-specific `liuyao` constraints**

In `src/consultation/prompt.ts`, extend the `liuyaoSpecialInstructions` block so it also contains:

```ts
15. 用神提示不能只给一句话，必须说明为什么重点看这个信号。
16. 应期提示不能只给一句时间窗口，必须说明为什么先看这个时间阶段。
17. 请把“为什么这样看”的解释写进 explanation，把关键六爻信号写进 coreSignals，把时间阶段说明写进 timeline 与 actionPlan。
```

Keep the existing `liuyao` lines and numbering coherent.

- [ ] **Step 2: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "feat: explain liuyao use-god and timing"
```

---

### Task 4: Render Explainable Liuyao Reasoning Sections

**Files:**
- Modify: `src/consultation/ReportPage.tsx`
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add report page RED tests**

In `src/consultation/ReportPage.test.tsx`, add a test that renders an unlocked `liuyao` thread and asserts the page shows:

```ts
expect(screen.getByText('为什么这样看')).toBeInTheDocument()
expect(screen.getByText('为什么先看这个时间窗口')).toBeInTheDocument()
```

and a locked-thread test asserting those headings are absent.

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: FAIL because these sections are not yet rendered.

- [ ] **Step 3: Render the new sections**

In `src/consultation/ReportPage.tsx`, inside the unlocked branch and after the `liuyaoSpecialization` card, insert:

```tsx
{reading.liuyaoSpecialization ? (
  <section className="grid gap-6 lg:grid-cols-2">
    <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
      <h2 className="mb-4 text-xl font-bold">为什么这样看</h2>
      <p className="mb-3 rounded-xl bg-black p-3 text-sm font-medium text-[#F2F2F2]">
        {reading.liuyaoSpecialization.useGodSummary}
      </p>
      <ul className="space-y-3 text-[#CCCCCC]">
        {reading.liuyaoSpecialization.useGodReasoning.map((item) => (
          <li key={item} className="rounded-xl bg-black p-3">{item}</li>
        ))}
      </ul>
    </div>

    <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
      <h2 className="mb-4 text-xl font-bold">为什么先看这个时间窗口</h2>
      <p className="mb-3 rounded-xl bg-black p-3 text-sm font-medium text-[#F2F2F2]">
        {reading.liuyaoSpecialization.timingHint}
      </p>
      <ul className="space-y-3 text-[#CCCCCC]">
        {reading.liuyaoSpecialization.timingReasoning.map((item) => (
          <li key={item} className="rounded-xl bg-black p-3">{item}</li>
        ))}
      </ul>
    </div>
  </section>
) : null}
```

Place this before the existing “误判提醒 / 依据对应建议 / 时间窗口” grid.

- [ ] **Step 4: Run report tests and build**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx src/consultation/reportReading.test.ts src/consultation/prompt.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/ReportPage.tsx src/consultation/ReportPage.test.tsx
git commit -m "feat: render explainable liuyao reasoning"
```

---

## Self-Review Notes

- Spec coverage: The plan covers all v2 requirements: stronger `useGod` and `timing` structure, prompt constraints, and unlocked report rendering.
- Placeholder scan: No `TBD` or implied future steps remain.
- Type consistency: `useGodSummary`, `useGodReasoning`, `timingHint`, and `timingReasoning` are defined once in Task 2 and referenced consistently in Task 4.
