import { describe, expect, it } from 'vitest'
import { buildReportReadingModel } from './reportReading'
import type { ConsultationReport } from './types'

const report: ConsultationReport = {
  summary: {
    title: '是否应该主动推进关系？',
    conclusion: '当前可以低压试探，但不宜直接摊牌。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['世爻受制', '应爻不稳', '动爻提示延迟'],
    explanation: '世爻受制说明主动方力量不足，应爻不稳说明对方态度尚未定。',
  },
  situation: {
    currentState: '双方仍有联系，但互动节奏不稳定。',
    hiddenFactors: ['对方仍在观察', '你容易因为焦虑加速推进'],
    opportunity: '可以通过轻量沟通确认对方反馈。',
    obstacle: '直接摊牌会让对方感到压力。',
  },
  riskWarnings: ['不要连续追问结果', '不要在情绪高点发长消息'],
  actionPlan: {
    immediate: ['先停一天观察对方反馈', '准备一个轻松话题'],
    shortTerm: ['未来两周保持低频联系'],
    avoid: ['避免逼问关系定义'],
  },
  timeline: {
    sevenDays: '七天内适合观察，不适合摊牌。',
    thirtyDays: '三十天内看对方是否主动增加互动。',
    ninetyDays: '九十天内判断是否值得继续投入。',
  },
  followUpSuggestions: ['我这周该主动吗？'],
}

describe('buildReportReadingModel', () => {
  it('turns a report into professional readable sections', () => {
    const model = buildReportReadingModel(report)

    expect(model.verdict.label).toBe('当前判断')
    expect(model.verdict.text).toBe(report.summary.conclusion)
    expect(model.evidence.title).toBe('术数依据')
    expect(model.evidence.items).toEqual(['世爻受制', '应爻不稳', '动爻提示延迟'])
    expect(model.translation.title).toBe('白话解释')
    expect(model.translation.text).toContain('双方仍有联系')
    expect(model.actionChecklist).toEqual([
      '先停一天观察对方反馈',
      '准备一个轻松话题',
      '未来两周保持低频联系',
    ])
    expect(model.timeline).toHaveLength(3)
    expect(model.misreadWarnings[0]).toContain('不要连续追问结果')
  })

  it('builds evidence to translation to action mappings', () => {
    const model = buildReportReadingModel(report)

    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]).toEqual({
      evidence: '世爻受制',
      translation: '说明当前阶段还需要先稳住核心节奏，再决定下一步如何推进。',
      action: '先停一天观察对方反馈',
    })
  })

  it('uses generic professional wording for action links', () => {
    const model = buildReportReadingModel(report)

    expect(model.actionLinks[0]?.translation).toBe('说明当前阶段还需要先稳住核心节奏，再决定下一步如何推进。')
    expect(model.actionLinks[1]?.translation).toBe('说明关键条件仍在调整，适合先看实际变化，再安排后续动作。')
    expect(model.actionLinks[2]?.translation).toBe('说明更适合按阶段观察趋势，不宜过早下最终结论。')
    expect(model.actionLinks.map((link) => link.translation).join(' ')).not.toContain('对方态度')
    expect(model.actionLinks.map((link) => link.translation).join(' ')).not.toContain('关系推远')
  })

  it('uses specialized bazi action link wording when available', () => {
    const model = buildReportReadingModel(
      {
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
        actionPlan: {
          immediate: ['先收拢目标，确认当前阶段优先级', '把正在消耗精力的事项减到最少'],
          shortTerm: ['用一个月复盘节奏是否更稳', '把扩张动作延后到节奏稳定后'],
          avoid: ['不要为了求快而同时铺开太多方向'],
        },
      },
      undefined,
      {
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
    )

    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]?.translation).toMatch(/阶段|节奏/)
    expect(model.actionLinks[1]?.translation).toMatch(/阶段|节奏/)
    expect(model.actionLinks[2]?.translation).toMatch(/阶段|节奏/)
    expect(model.actionLinks.map((link) => link.translation).join(' ')).not.toContain('对方')
  })

  it('keeps generic compatibility wording for bazi when no specialized source is provided', () => {
    const model = buildReportReadingModel(
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
          explanation: '命理重心在于先稳住根基，再看阶段节奏。',
        },
      },
      undefined,
      undefined,
    )

    expect(model.actionLinks[0]?.translation).toBe('说明当前阶段还需要先稳住核心节奏，再决定下一步如何推进。')
  })

  it('prefers specialized qimen action links by method when specialized links exist', () => {
    const model = buildReportReadingModel(
      {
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
        actionPlan: {
          immediate: ['先停一停，观察三天内反馈', '只发一次低压力消息'],
          shortTerm: ['根据回复质量决定下一步', '保留自己的节奏感'],
          avoid: ['情绪化追问'],
        },
      },
      undefined,
      undefined,
      {
        dutyChief: '天辅',
        dutyDoor: '开门',
        palaces: [
          { position: 6, name: '乾宫', direction: '西北', earthStem: '庚', heavenStem: '壬', star: '天辅', door: '开门', deity: '九天', isCenter: false },
        ],
        keyPoints: ['先守后动'],
      },
    )

    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]?.translation).toContain('开门')
    expect(model.actionLinks[1]?.translation).toContain('天辅')
    expect(model.actionLinks[2]?.translation).toMatch(/乾|西北/)
    expect(model.actionLinks.map((link) => link.action).join(' ')).toContain('先守后动')
  })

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
      useGodSummary: '本次重点先看世应位置、动爻变化与当前主导力量。',
      useGodReasoning: [
        '世爻在三爻，代表当前主动方或主观意志所在位置，需要先看这股力量是否稳定。',
        '应爻在上爻，代表外部回应或对位条件，世应之间的距离与状态决定了事情是否容易顺畅推进。',
        '本卦出现2处动爻，说明局势并非静止，更适合观察变化过程而不是立刻下最终结论。',
      ],
      timingHint: '先看 7 天与 30 天内的节奏变化，再决定是否继续推进。',
      timingReasoning: [
        '短期先看 7 天，是为了观察动爻引发的第一轮变化是否出现。',
        '30 天用于观察外部回应、节奏和资源条件是否开始成形。',
        '90 天是中期复盘节点，用来判断这件事是否值得继续投入或需要及时换路。',
      ],
    })
  })

  it('keeps no-moving-lines timing hint and reasoning internally coherent', () => {
    const model = buildReportReadingModel(report, {
      originalHexagramName: '乾为天',
      movingLines: [],
      worldLine: 2,
      responseLine: 5,
    })

    expect(model.liuyaoSpecialization?.timingHint).toBe('先看 30 天内的稳定趋势，再决定是否调整长期期待。')
    expect(model.liuyaoSpecialization?.timingReasoning).toEqual([
      '先看 30 天，是为了确认局势是否保持当前稳定状态。',
      '接着看 90 天，用来观察外部回应、节奏和资源条件是否逐步成形。',
      '如果 90 天内仍无明显变化，就要重新评估这件事是否值得继续投入。',
    ])
  })

  it('returns undefined specialization when liuyao source lines are invalid', () => {
    const model = buildReportReadingModel(report, {
      originalHexagramName: '乾为天',
      changedHexagramName: '天风姤',
      movingLines: [1, 7],
      worldLine: 0,
      responseLine: 6,
    })

    expect(model.liuyaoSpecialization).toBeUndefined()
  })

  it('returns undefined specialization for non-liuyao reports even with source data', () => {
    const model = buildReportReadingModel(
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'qimen',
          methodLabel: '奇门决策',
        },
      },
      {
        originalHexagramName: '乾为天',
        changedHexagramName: '天风姤',
        movingLines: [1, 4],
        worldLine: 3,
        responseLine: 6,
      },
    )

    expect(model.liuyaoSpecialization).toBeUndefined()
  })

  it('uses category-neutral wording in liuyao specialization details', () => {
    const model = buildReportReadingModel(report, {
      originalHexagramName: '乾为天',
      movingLines: [2],
      worldLine: 2,
      responseLine: 5,
    })

    expect(model.liuyaoSpecialization?.useGodSummary).not.toContain('关系')
    expect(model.liuyaoSpecialization?.useGodReasoning.join(' ')).not.toContain('关系')
    expect(model.liuyaoSpecialization?.timingHint).not.toContain('反馈变化')
  })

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
})
