# Qimen Specialized Report V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `qimen` as the third method on top of the fixed `SpecializedReportModel` so users get a readable strategy-oriented Qimen report without introducing page-specific rendering logic.

**Architecture:** Reuse the shared specialized-report protocol already proven by `liuyao` and `bazi`, then implement a `qimen` adapter in `specializedReport.ts`. Keep `ReportPage` protocol-driven and verify it can render `qimen` through the same shared skeleton with no new page special cases.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing `generateQiMenChart()` output in `src/games/qimen/logic.ts`, shared report protocol in `src/consultation/specializedReport.ts`.

---

## File Structure

- Modify: `src/consultation/specializedReport.ts`
  - Add `qimen` source parsing and adapter.
- Modify: `src/consultation/specializedReport.test.ts`
  - Add RED/PASS tests for `qimen` specialized skeleton generation and malformed source fallback.
- Modify: `src/consultation/prompt.ts`
  - Add `qimen`-specific prompt constraints.
- Modify: `src/consultation/prompt.test.ts`
  - Add tests for the `qimen` prompt guidance.
- Modify: `src/consultation/ReportPage.test.tsx`
  - Add render coverage proving the page can show `qimen` specialized content through the shared skeleton.

## Scope Boundary

This plan does not:

- Build a full Qimen nine-palace UI
- Add complex direction pickers or movement simulations
- Add full 格局/八神/九星 expert decomposition beyond user-facing summaries
- Change `ReportPage` component structure beyond test-covered rendering of the shared skeleton
- Migrate `zhougong` or `palmistry`

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/specializedReport.test.ts src/consultation/prompt.test.ts src/consultation/ReportPage.test.tsx`
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Qimen Skeleton Tests

**Files:**
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add a `qimen` RED test**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('builds a balanced specialized skeleton for qimen reports', () => {
  const qimenReport: ConsultationReport = {
    ...report,
    summary: {
      title: '当前局势判断',
      conclusion: '当前更适合先试探，再决定是否扩大动作。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'qimen',
      methodLabel: '奇门决策',
      coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
      explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
    },
    situation: {
      currentState: '现在的机会窗口已经出现，但还没到重仓推进的时候。',
      hiddenFactors: ['外部反馈仍在变化'],
      opportunity: '适合先做小范围试探。',
      obstacle: '过早压重会放大试错成本。',
    },
  }

  const model = buildSpecializedReportModel(
    {
      id: 'thread-qimen',
      recommendation: {
        method: 'qimen',
        label: '奇门决策',
        reason: '测试用奇门推荐',
        alternatives: [],
      },
      divinationData: {
        dutyChief: '天辅',
        dutyDoor: '开门',
        palaces: [
          { position: 6, name: '六宫（乾）', direction: '西北', earthStem: '庚', heavenStem: '壬', star: '天辅', door: '开门', deity: '九天', isCenter: false },
        ],
        keyPoints: ['先守后动'],
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    qimenReport,
  )

  expect(model.method).toBe('qimen')
  expect(model.resultCard).not.toBeNull()
  expect(model.resultCard?.items.map((item) => item.label)).toEqual(
    expect.arrayContaining(['局势重心', '关键门象', '关键星象', '关键落宫', '行动方向']),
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

Expected: FAIL because `specializedReport.ts` has no `qimen` adapter yet and falls back to `resultCard: null`.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement the Qimen Adapter

**Files:**
- Modify: `src/consultation/specializedReport.ts`
- Modify: `src/consultation/specializedReport.test.ts`

- [ ] **Step 1: Add `QimenSource` and parser**

In `src/consultation/specializedReport.ts`, add above the adapter functions:

```ts
type QimenSource = {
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

const getQimenSource = (value: unknown): QimenSource | null => {
  if (!isRecord(value)) return null
  const { dutyChief, dutyDoor, palaces, keyPoints } = value

  const isPalace = (
    palace: unknown,
  ): palace is {
    position: number
    name: string
    direction: string
    earthStem: string
    heavenStem: string
    star: string
    door: string
    deity: string
    isCenter: boolean
  } =>
    isRecord(palace) &&
    typeof palace.position === 'number' &&
    typeof palace.name === 'string' &&
    typeof palace.direction === 'string' &&
    typeof palace.earthStem === 'string' &&
    typeof palace.heavenStem === 'string' &&
    typeof palace.star === 'string' &&
    typeof palace.door === 'string' &&
    typeof palace.deity === 'string' &&
    typeof palace.isCenter === 'boolean'

  if (typeof dutyChief !== 'string' || typeof dutyDoor !== 'string') return null
  if (!Array.isArray(palaces) || !palaces.every(isPalace)) return null
  if (!Array.isArray(keyPoints) || !keyPoints.every((item) => typeof item === 'string')) return null

  return { dutyChief, dutyDoor, palaces, keyPoints }
}
```

- [ ] **Step 2: Add the adapter**

In `src/consultation/specializedReport.ts`, add:

```ts
const buildQimenSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'>,
  report: ConsultationReport,
): SpecializedReportModel => {
  const base = buildGenericModel('qimen', report)
  const source = getQimenSource(thread.divinationData)

  if (!source) return base

  const keyPalace = source.palaces[0]

  return {
    ...base,
    resultCard: {
      title: '奇门局势重点',
      items: [
        { label: '局势重心', value: report.divinationBasis.coreSignals[2] ?? report.situation.currentState },
        { label: '关键门象', value: source.dutyDoor },
        { label: '关键星象', value: source.dutyChief },
        { label: '关键落宫', value: keyPalace ? `${keyPalace.name} · ${keyPalace.direction}` : '局位待观察' },
        { label: '行动方向', value: source.keyPoints[0] ?? '先试探，再推进' },
      ],
    },
    whyThisMatters: {
      title: '为什么这样看',
      summary: '奇门更强调局势、时机和行动顺序，而不是只看单一结果。',
      reasons: [
        `${source.dutyDoor}提示当前最适合优先观察的外部机会窗口。`,
        `${source.dutyChief}代表当前盘面中最值得优先参考的策略信号。`,
        keyPalace
          ? `${keyPalace.name}落在${keyPalace.direction}，说明这轮判断更适合先顺着当前局势找入口。`
          : '当前局势仍要先找对入口，再决定是否扩大动作。',
      ],
    },
    actionLinks: [
      {
        evidence: report.divinationBasis.coreSignals[0] ?? '门象信号一',
        plainLanguage: '说明当前机会窗口是开的，但更适合先小范围验证，而不是立刻压重。',
        action: getPrimaryAction(report, 0),
      },
      {
        evidence: report.divinationBasis.coreSignals[1] ?? '门象信号二',
        plainLanguage: '说明当前策略要以节奏控制和信息确认优先，避免一口气把动作做满。',
        action: getPrimaryAction(report, 1),
      },
      {
        evidence: report.divinationBasis.coreSignals[2] ?? '局势信号三',
        plainLanguage: report.situation.obstacle
          ? `当前最重要的是先稳住动作边界，避免${report.situation.obstacle}带来的额外消耗。`
          : '当前更适合先守住节奏，再看是否需要继续推进。',
        action: getPrimaryAction(report, 2),
      },
    ],
    timing: {
      title: '为什么先看这个时间窗口',
      summary: '奇门更适合看局势变化和动作时机，所以时间窗口重点在“什么时候动更顺”。',
      reasons: [
        '7 天用于观察短期动作后的第一轮局势反馈。',
        '30 天适合复盘局势是否真正成形，判断当前策略是否有效。',
        '90 天是判断是否继续沿用当前策略、还是需要换路的重要节点。',
      ],
      windows: [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    },
  }
}
```

- [ ] **Step 3: Update dispatcher**

In `buildSpecializedReportModel`, change:

```ts
  if (thread.recommendation.method === 'bazi' && report.divinationBasis.method === 'bazi') {
    return buildBaziSpecializedReport(thread, report)
  }

  return buildGenericModel(report.divinationBasis.method, report)
```

to:

```ts
  if (thread.recommendation.method === 'bazi' && report.divinationBasis.method === 'bazi') {
    return buildBaziSpecializedReport(thread, report)
  }

  if (thread.recommendation.method === 'qimen' && report.divinationBasis.method === 'qimen') {
    return buildQimenSpecializedReport(thread, report)
  }

  return buildGenericModel(report.divinationBasis.method, report)
```

- [ ] **Step 4: Add malformed qimen fallback test**

Append this test to `src/consultation/specializedReport.test.ts`:

```ts
it('falls back to a generic skeleton when qimen source is malformed', () => {
  const qimenReport: ConsultationReport = {
    ...report,
    divinationBasis: {
      method: 'qimen',
      methodLabel: '奇门决策',
      coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
      explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
    },
  }

  const model = buildSpecializedReportModel(
    {
      id: 'thread-qimen-invalid',
      recommendation: {
        method: 'qimen',
        label: '奇门决策',
        reason: '测试用奇门推荐',
        alternatives: [],
      },
      divinationData: {
        dutyChief: '天辅',
        dutyDoor: '开门',
        palaces: [],
        keyPoints: ['先守后动'],
      },
    } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
    qimenReport,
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
git add src/consultation/specializedReport.ts src/consultation/specializedReport.test.ts
git commit -m "feat: add qimen specialized report adapter"
```

---

### Task 3: Add Qimen Prompt Constraints

**Files:**
- Modify: `src/consultation/prompt.ts`
- Modify: `src/consultation/prompt.test.ts`

- [ ] **Step 1: Add a `qimen` RED test**

Append this test to `src/consultation/prompt.test.ts`:

```ts
it('requires qimen prompts to explain situation focus, timing, and strategy in plain language', () => {
  const prompt = buildConsultationReportPrompt(
    {
      category: 'career',
      question: '现在适合推进这个合作吗？',
      background: '我想判断时机和策略。',
      focusAreas: ['行动建议'],
    },
    'qimen',
    { chart: 'mock-qimen-chart' },
  )

  expect(prompt).toContain('说明当前局势重心')
  expect(prompt).toContain('解释为什么重点看这些门象、星象或落宫信号')
  expect(prompt).toContain('把术数术语翻成用户能读懂的策略语言')
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: FAIL because there is no `qimen`-specific prompt block yet.

- [ ] **Step 3: Add `qimen` prompt block**

In `src/consultation/prompt.ts`, add:

```ts
  const qimenSpecialInstructions =
    method === 'qimen'
      ? `
11. 这是奇门咨询，必须说明当前局势重心、关键门象、关键星象或关键落宫，并指出当前行动方向。
12. 必须解释为什么重点看这些门象、星象或落宫信号，而不是只报术语结论。
13. 必须把术数术语翻成用户能读懂的策略语言，让用户知道当前更适合先守、先试探还是继续推进。`
      : ''
```

Then insert `${qimenSpecialInstructions}` in the prompt body next to the existing method-specific blocks.

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/prompt.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/prompt.test.ts
git commit -m "feat: add qimen prompt constraints"
```

---

### Task 4: Verify Report Page Renders Qimen Through the Shared Skeleton

**Files:**
- Modify: `src/consultation/ReportPage.test.tsx`

- [ ] **Step 1: Add a `qimen` render test**

Append this test to `src/consultation/ReportPage.test.tsx`:

```ts
it('renders qimen specialized content through the shared skeleton', () => {
  getConsultationThread.mockReturnValue({
    ...makeThread(true),
    recommendation: {
      method: 'qimen',
      label: '奇门决策',
      reason: '时机与策略适合奇门。',
      alternatives: [],
    },
    divinationData: {
      dutyChief: '天辅',
      dutyDoor: '开门',
      palaces: [
        { position: 6, name: '六宫（乾）', direction: '西北', earthStem: '庚', heavenStem: '壬', star: '天辅', door: '开门', deity: '九天', isCenter: false },
      ],
      keyPoints: ['先守后动'],
    },
    fullReport: {
      ...report,
      summary: {
        title: '当前局势判断',
        conclusion: '当前更适合先试探，再决定是否扩大动作。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
        explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
      },
    },
    freeReport: {
      ...report,
      summary: {
        title: '当前局势判断',
        conclusion: '当前更适合先试探，再决定是否扩大动作。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势'],
        explanation: '先看当前局势重心。',
      },
    },
  })

  const markup = renderReportPage()

  expect(markup).toContain('奇门局势重点')
  expect(markup).toContain('关键门象')
  expect(markup).toContain('为什么这样看')
  expect(markup).toContain('为什么先看这个时间窗口')
})
```

- [ ] **Step 2: Run tests to verify page compatibility**

Run:

```bash
npm run test -- src/consultation/ReportPage.test.tsx
```

Expected: PASS without changing `ReportPage.tsx`, proving the fixed skeleton already supports a third method.

- [ ] **Step 3: Commit**

```bash
git add src/consultation/ReportPage.test.tsx
git commit -m "test: cover qimen specialized report rendering"
```

---

## Self-Review Notes

- Spec coverage: The plan covers `qimen` adapter creation, `qimen` prompt constraints, and shared-page rendering verification.
- Placeholder scan: No `TBD` or deferred implementation placeholders remain.
- Type consistency: `SpecializedReportModel` stays unchanged; only a new adapter fills it.
