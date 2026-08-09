import { describe, expect, it } from 'vitest'

import { buildFallbackReport } from '../../consultation/reportTemplate'
import { buildSpecializedReportModel } from '../../consultation/specializedReport'
import type { ConsultationReport } from '../../consultation/types'
import { generateQiMenChart } from './logic'

const baseReport: ConsultationReport = {
  summary: {
    title: '奇门局势判断',
    conclusion: '先找对入口，再决定是否加码。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'qimen',
    methodLabel: '奇门决策',
    coreSignals: ['用神宫', '值使门', '局数'],
    explanation: '程序用神宫与门象摘要。',
  },
  situation: {
    currentState: '局势待确认。',
    hiddenFactors: ['外部反馈未完全显现'],
    opportunity: '适合小范围试探。',
    obstacle: '不宜一次压重。',
  },
  riskWarnings: ['不要跳过用神宫九宫平均用力'],
  actionPlan: {
    immediate: ['先沿用神宫做一次低风险试探'],
    shortTerm: ['两周内复盘反馈'],
    avoid: ['硬冲加压'],
  },
  timeline: {
    sevenDays: '七天内观察入口是否打开。',
    thirtyDays: '三十天看推进是否顺势。',
    ninetyDays: '九十天再判断是否扩大投入。',
  },
  followUpSuggestions: ['现在适合小试吗？'],
}

describe('qimen family/wealth usefulGod golden path', () => {
  it('maps family category to 休门 usefulGod into fallback and specialized report', () => {
    const chart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'family' })

    expect(chart.usefulGod?.method).toBe('qimen-useful-god-v1')
    expect(chart.usefulGod?.relationHint).toBe('休门')
    expect(chart.usefulGod?.note).toContain('家庭')

    const fallback = buildFallbackReport(
      {
        category: 'family',
        question: '家里沟通怎么推进更合适',
        background: '',
        focusAreas: [],
      },
      'qimen',
      chart,
    )

    expect(
      fallback.divinationBasis.coreSignals.some((signal) => signal.includes('用神宫')),
    ).toBe(true)
    expect(fallback.divinationBasis.explanation).toMatch(/程序用神宫|休门/)
    expect(fallback.divinationBasis.explanation).toContain('家庭沟通或关系缓和入口')

    const model = buildSpecializedReportModel(
      {
        intake: {
          category: 'family',
          question: '家里沟通怎么推进更合适',
          background: '',
          focusAreas: [],
        },
        recommendation: { method: 'qimen', label: '奇门决策', reason: '', alternatives: [] },
        divinationData: chart,
      },
      {
        ...baseReport,
        divinationBasis: {
          ...baseReport.divinationBasis,
          coreSignals: fallback.divinationBasis.coreSignals,
        },
      },
    )

    expect(
      model.resultCard?.items.some(
        (item) => item.label === '用神宫' && item.value.includes('休门'),
      ),
    ).toBe(true)
    expect(model.translation.text).toMatch(/用神宫|休门|试探/)
    expect(model.translation.text).toContain('家庭沟通或关系缓和入口')
  })

  it('maps wealth category to 生门 usefulGod into fallback signals', () => {
    const chart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'wealth' })

    expect(chart.usefulGod?.relationHint).toBe('生门')
    expect(chart.usefulGod?.note).toContain('财运')

    const fallback = buildFallbackReport(
      {
        category: 'wealth',
        question: '这笔收益机会现在适合跟进吗',
        background: '',
        focusAreas: [],
      },
      'qimen',
      chart,
    )

    expect(
      fallback.divinationBasis.coreSignals.some((signal) =>
        signal.includes(`用神宫：${chart.usefulGod?.palacePosition}宫`),
      ),
    ).toBe(true)
    expect(fallback.divinationBasis.explanation).toContain('程序用神宫')

    const model = buildSpecializedReportModel(
      {
        intake: {
          category: 'wealth',
          question: '这笔收益机会现在适合跟进吗',
          background: '',
          focusAreas: [],
        },
        recommendation: { method: 'qimen', label: '奇门决策', reason: '', alternatives: [] },
        divinationData: chart,
      },
      {
        ...baseReport,
        divinationBasis: {
          ...baseReport.divinationBasis,
          coreSignals: fallback.divinationBasis.coreSignals,
        },
      },
    )
    expect(model.translation.text).toContain('财运机会或资源生发入口')
  })

  it('maps career/fortune to 开门 and relationship to 休门', () => {
    const careerChart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'career' })
    expect(careerChart.usefulGod?.relationHint).toBe('开门')
    expect(careerChart.usefulGod?.note).toContain('事业')

    const fortuneChart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'fortune' })
    expect(fortuneChart.usefulGod?.relationHint).toBe('开门')
    expect(fortuneChart.usefulGod?.note).toContain('综合')

    const relationshipChart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), {
      category: 'relationship',
    })
    expect(relationshipChart.usefulGod?.relationHint).toBe('休门')
    expect(relationshipChart.usefulGod?.note).toContain('关系')

    const careerFallback = buildFallbackReport(
      {
        category: 'career',
        question: '这个合作现在适合推进吗',
        background: '',
        focusAreas: [],
      },
      'qimen',
      careerChart,
    )
    expect(careerFallback.divinationBasis.explanation).toMatch(/程序用神宫|开门/)
  })
})
