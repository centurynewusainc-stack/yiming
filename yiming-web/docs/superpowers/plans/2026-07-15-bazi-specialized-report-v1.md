# Bazi Specialized Report V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `bazi` as the second method on top of the fixed `SpecializedReportModel` so long-term destiny/personality reports gain clear labels, explanation blocks, action links, and timing sections without creating page-specific rendering logic.

**Architecture:** Reuse the fixed specialized-report protocol introduced for `liuyao`, then add a `bazi` adapter inside `specializedReport.ts`. The page remains protocol-driven and unchanged except for tests confirming `bazi` content renders through the same shared sections.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing `generateBaZiChart()` output in `src/games/bazi/logic.ts`, shared report protocol in `src/consultation/specializedReport.ts`.

---

## File Structure

- Modify: `src/consultation/specializedReport.ts`
  - Add `bazi` source parsing and adapter.
- Modify: `src/consultation/specializedReport.test.ts`
  - Add failing and passing tests for `bazi` specialized skeleton generation.
- Modify: `src/consultation/ReportPage.test.tsx`
  - Add render coverage proving the page can show `bazi` specialized sections through the fixed skeleton.
- Modify: `src/consultation/prompt.ts`
  - Add `bazi`-specific prompt guidance within the existing JSON contract.
- Modify: `src/consultation/prompt.test.ts`
  - Add tests for the `bazi` prompt constraints.

## Scope Boundary

This plan does not:

- Build a full `bazi` chart table UI
- Add detailed 大运流年推演
- Add ten-gods expert breakdowns beyond lightweight user-facing summary
- Change `ReportPage` layout rules beyond what is needed for test coverage
- Migrate `qimen`, `zhougong`, or `palmistry`

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Bazi Skeleton Tests

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add a `bazi` RED test**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('builds a balanced specialized skeleton for bazi reports', () => {
  const baziReport: ConsultationReport = {
    ...report,
    summary: {
      title: '长期方向判断',
      conclusion: '当前更适合稳步积累，再逐步扩大投入。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'bazi',
      methodLabel: '八字命盘',
      coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
      explanation: '命理重心在于先稳住根基，再看阶段节奏。',
    },
    situation: {
      currentState: '当前处于积累与校准方向的阶段。',
      hiddenFactors: ['资源分配尚未稳定'],
      opportunity: '适合把已有优势固化成稳定路径。',
      obstacle: '过早激进扩张会放大负担。',
    },
  }

  const model = buildSpecializedReportModel(
    {
      id: 'thread-bazi',
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '测试用八字推荐',
        alternatives: [],
      },
      divinationData: {
        name: '用户',
        gender: '男',
        zodiacAnimal: '虎',
        constellation: '金牛座',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '乙', branch: '卯' },
          day: { stem: '丙', branch: '午' },
          hour: { stem: '丁', branch: '酉' },
        },
        wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
        keyPoints: ['先立足，再扩张'],
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    baziReport,
  )

  expect(model.method).toBe('bazi')
  expect(model.resultCard?.title).toBe('八字命理重点')
  expect(model.resultCard?.items).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ label: '日主' }),
      expect.objectContaining({ label: '五行重心' }),
      expect.objectContaining({ label: '当前阶段重点' }),
    ]),
  )
  expect(model.whyThisMatters).toEqual(
    expect.objectContaining({
      title: '为什么这样看',
      summary: expect.any(String),
    }),
  )
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: FAIL because `specializedReport.ts` has no `bazi` adapter yet and will fall back to `resultCard: null`.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement the Bazi Adapter

**Files:**
- Modify: `src/consultation/specializedReport.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add `BaziSource` and parser**

In `src/consultation/specializedReport.ts`, add above the adapter functions:

```ts
type BaziSource = {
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

const getBaziSource = (value: unknown): BaziSource | null => {
  if (!isRecord(value)) return null
  const { gender, zodiacAnimal, constellation, fourPillars, wuxingAnalysis, keyPoints } = value

  const hasPillar = (pillar: unknown): pillar is { stem: string; branch: string } =>
    isRecord(pillar) && typeof pillar.stem === 'string' && typeof pillar.branch === 'string'

  if ((gender !== '男' && gender !== '女') || typeof zodiacAnimal !== 'string' || typeof constellation !== 'string') {
    return null
  }

  if (
    !isRecord(fourPillars) ||
    !hasPillar(fourPillars.year) ||
    !hasPillar(fourPillars.month) ||
    !hasPillar(fourPillars.day) ||
    !hasPillar(fourPillars.hour)
  ) {
    return null
  }

  if (!isRecord(wuxingAnalysis) || !Object.values(wuxingAnalysis).every((value) => typeof value === 'number')) {
    return null
  }

  if (!Array.isArray(keyPoints) || !keyPoints.every((item) => typeof item === 'string')) {
    return null
  }

  return {
    gender,
    zodiacAnimal,
    constellation,
    fourPillars: {
      year: fourPillars.year,
      month: fourPillars.month,
      day: fourPillars.day,
      hour: fourPillars.hour,
    },
    wuxingAnalysis: wuxingAnalysis as Record<string, number>,
    keyPoints,
  }
}
```

- [ ] **Step 2: Add the adapter**

In `src/consultation/specializedReport.ts`, add:

```ts
const getDominantWuxing = (wuxingAnalysis: Record<string, number>): string => {
  return Object.entries(wuxingAnalysis).sort((left, right) => right[1] - left[1])[0]?.[0] ?? '平衡'
}

const buildBaziSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
): SpecializedReportModel => {
  const base = buildGenericModel('bazi', report)
  const source = getBaziSource(thread.divinationData)

  if (!source) return base

  return {
    ...base,
    resultCard: {
      title: '八字命理重点',
      items: [
        { label: '日主', value: `${source.fourPillars.day.stem}${source.fourPillars.day.branch}` },
        { label: '五行重心', value: getDominantWuxing(source.wuxingAnalysis) },
        { label: '命理重心', value: report.divinationBasis.coreSignals[0] ?? '当前命理重心待观察' },
        { label: '当前阶段重点', value: report.divinationBasis.coreSignals[2] ?? report.situation.currentState },
        { label: '用神方向提示', value: source.keyPoints[0] ?? '先稳住重心，再谈扩张' },
      ],
    },
    whyThisMatters: {
      title: '为什么这样看',
      summary: '八字更强调底层状态、阶段重心和长期节奏，而不是单一短期波动。',
      reasons: [
        `日主为${source.fourPillars.day.stem}${source.fourPillars.day.branch}，决定了当前主导力量和承压方式。`,
        `${getDominantWuxing(source.wuxingAnalysis)}气更强，说明当前判断重点要放在资源如何流通与平衡。`,
        '当前阶段更看重节奏是否稳固，因此要先判断能否承接后续变化，而不是立刻求快。',
      ],
    },
    timing: {
      title: '为什么先看这个时间窗口',
      summary: '八字偏长期节奏，所以 7 / 30 / 90 天更像阶段观察点，而不是精准应期。',
      reasons: [
        '7 天用于观察当前状态是否正在偏离既有节奏。',
        '30 天适合复盘阶段反馈，判断方向是否稳定。',
        '90 天代表一个更完整的阶段节点，适合重新评估是否继续投入。',
      ],
      windows: [
        { label: '7 天', text: report.timeline.sevenDays },
        { label: '30 天', text: report.timeline.thirtyDays },
        { label: '90 天', text: report.timeline.ninetyDays },
      ],
    },
  }
}
```

- [ ] **Step 3: Update dispatcher**

In `buildSpecializedReportModel`, change:

```ts
  if (thread.recommendation.method === 'liuyao' && report.divinationBasis.method === 'liuyao') {
    return buildLiuyaoSpecializedReport(thread, report)
  }

  return buildGenericModel(report.divinationBasis.method, report)
```

to:

```ts
  if (thread.recommendation.method === 'liuyao' && report.divinationBasis.method === 'liuyao') {
    return buildLiuyaoSpecializedReport(thread, report)
  }

  if (thread.recommendation.method === 'bazi' && report.divinationBasis.method === 'bazi') {
    return buildBaziSpecializedReport(thread, report)
  }

  return buildGenericModel(report.divinationBasis.method, report)
```

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/specializedReport.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/specializedReport.ts src/consultation/specializedReport.test.ts
git commit -m "feat: add bazi specialized report adapter"
```

---

### Task 3: Add Bazi Prompt Constraints

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add RED test for `bazi` prompt**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires bazi prompts to explain destiny focus and stage timing in plain language', () => {
  const prompt = buildConsultationReportPrompt(
    {
      category: 'career',
      question: '未来几年我适合继续深耕当前方向吗？',
      background: '想判断长期发展。',
      focusAreas: ['长期发展'],
    },
    'bazi',
    { fourPillars: 'mock' },
  )

  expect(prompt).toContain('说明当前命理重心')
  expect(prompt).toContain('解释为什么重点看这些命理信号')
  expect(prompt).toContain('把命理术语翻成普通用户能读懂的语言')
})
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL because current prompt only has `liuyao` specialization rules.

- [ ] **Step 3: Add `bazi` prompt block**

In `src/consultation/prompt.ts`, add a `baziSpecialInstructions` block similar to the `liuyao` one:

```ts
  const baziSpecialInstructions =
    method === 'bazi'
      ? `
11. 这是八字咨询，必须说明当前命理重心、五行倾向、阶段重点与用神方向提示。
12. 必须解释为什么重点看这些命理信号，而不是只列出术语。
13. 必须把命理术语翻成普通用户能读懂的语言，并给出阶段性建议。`
      : ''
```

Then insert `${baziSpecialInstructions}` in the prompt body next to the existing method-specific blocks.

- [ ] **Step 4: Run test to verify GREEN**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "feat: add bazi prompt constraints"
```

---

### Task 4: Verify Report Page Handles Bazi Through the Shared Skeleton

**Files:**
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add a `bazi` render test**

Append a test to `src/consultation/ReportPage.test.tsx`:

```ts
it('renders bazi specialized content through the shared skeleton', () => {
  getConsultationThread.mockReturnValue({
    ...makeThread(true),
    recommendation: {
      method: 'bazi',
      label: '八字命盘',
      reason: '长期方向适合八字。',
      alternatives: [],
    },
    divinationData: {
      gender: '男',
      zodiacAnimal: '虎',
      constellation: '金牛座',
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '乙', branch: '卯' },
        day: { stem: '丙', branch: '午' },
        hour: { stem: '丁', branch: '酉' },
      },
      wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
      keyPoints: ['先立足，再扩张'],
    },
    fullReport: {
      ...report,
      summary: {
        title: '长期方向判断',
        conclusion: '当前更适合稳步积累，再逐步扩大投入。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
        explanation: '命理重心在于先稳住根基，再看阶段节奏。',
      },
    },
    freeReport: {
      ...report,
      summary: {
        title: '长期方向判断',
        conclusion: '当前更适合稳步积累，再逐步扩大投入。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱'],
        explanation: '先看长期重心。',
      },
    },
  })

  const markup = renderReportPage()

  expect(markup).toContain('八字命理重点')
  expect(markup).toContain('日主')
  expect(markup).toContain('为什么这样看')
  expect(markup).toContain('为什么先看这个时间窗口')
})
```

- [ ] **Step 2: Run tests to verify page compatibility**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: PASS without changing `ReportPage.tsx`, proving the fixed skeleton already allows a second adapter.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/ReportPage.test.tsx
git commit -m "test: cover bazi specialized report rendering"
```

---

## Self-Review Notes

- Spec coverage: The plan covers `bazi` adapter creation, `bazi` prompt constraints, and shared-page rendering verification.
- Placeholder scan: No `TBD` or deferred implementation placeholders remain.
- Type consistency: `SpecializedReportModel`, `resultCard`, `whyThisMatters`, `timing`, and `warnings` remain unchanged; only the `bazi` adapter fills them.
