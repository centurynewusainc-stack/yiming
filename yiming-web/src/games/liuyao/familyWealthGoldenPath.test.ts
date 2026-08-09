import { describe, expect, it } from 'vitest'

import { buildFallbackReport } from '../../consultation/reportTemplate'
import { buildSpecializedReportModel } from '../../consultation/specializedReport'
import type { ConsultationReport } from '../../consultation/types'
import { generatePlumBlossomHexagram } from './logic'
import { selectUseGod } from './useGod'

const baseReport: ConsultationReport = {
  summary: {
    title: '事项判断',
    conclusion: '先看用神与世应，再决定动作轻重。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['用神', '世应', '六亲'],
    explanation: '程序用神与六亲摘要。',
  },
  situation: {
    currentState: '局势待确认。',
    hiddenFactors: ['外部条件未完全显现'],
    opportunity: '适合小范围试探。',
    obstacle: '不宜一次压重。',
  },
  riskWarnings: ['不要跳过用神只看热闹动爻'],
  actionPlan: {
    immediate: ['先确认一个可验证小目标'],
    shortTerm: ['两周内复盘反馈'],
    avoid: ['情绪化摊牌'],
  },
  timeline: {
    sevenDays: '七天内观察第一轮变化。',
    thirtyDays: '三十天看趋势是否成形。',
    ninetyDays: '九十天再判断长期投入。',
  },
  followUpSuggestions: ['下一步适合主动吗？'],
}

describe('liuyao family/wealth useGod golden path', () => {
  it('maps family category to 父母 and surfaces world/response six-relation labels', () => {
    const chart = generatePlumBlossomHexagram(
      2024,
      7,
      21,
      10,
      '家里沟通怎么推进更合适',
      new Date(2024, 6, 21, 10, 0, 0),
    )
    const useGod = selectUseGod({
      category: 'family',
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })

    expect(useGod.relation).toBe('父母')
    expect(useGod.yaoPositions.length).toBeGreaterThan(0)

    const fallback = buildFallbackReport(
      {
        category: 'family',
        question: '家里沟通怎么推进更合适',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { ...chart, useGod },
    )

    expect(fallback.divinationBasis.coreSignals.some((signal) => signal.includes('用神：父母'))).toBe(
      true,
    )
    expect(fallback.divinationBasis.explanation).toContain('家庭责任与相处承托')
    expect(fallback.divinationBasis.coreSignals.some((signal) => signal.startsWith('六亲：世'))).toBe(
      true,
    )

    const model = buildSpecializedReportModel(
      {
        intake: {
          category: 'family',
          question: '家里沟通怎么推进更合适',
          background: '',
          focusAreas: [],
        },
        recommendation: { method: 'liuyao', label: '六爻占问', reason: '', alternatives: [] },
        divinationData: { ...chart, useGod },
      },
      {
        ...baseReport,
        divinationBasis: {
          ...baseReport.divinationBasis,
          coreSignals: fallback.divinationBasis.coreSignals,
        },
      },
    )

    expect(model.resultCard?.items.some((item) => item.label === '用神' && item.value.includes('父母'))).toBe(
      true,
    )
    expect(model.resultCard?.items.some((item) => item.label === '世爻' && item.value.includes('·'))).toBe(
      true,
    )
    expect(model.translation.text).toMatch(/用神|父母|六亲|世爻/)
    expect(model.translation.text).toContain('家庭责任与相处承托')
  })

  it('maps wealth category to 妻财 into fallback and specialized report', () => {
    const chart = generatePlumBlossomHexagram(
      2024,
      8,
      8,
      15,
      '这笔收益机会现在适合跟进吗',
      new Date(2024, 7, 8, 15, 0, 0),
    )
    const useGod = selectUseGod({
      category: 'wealth',
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })

    expect(useGod.relation).toBe('妻财')

    const fallback = buildFallbackReport(
      {
        category: 'wealth',
        question: '这笔收益机会现在适合跟进吗',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { ...chart, useGod },
    )

    expect(fallback.divinationBasis.coreSignals.some((signal) => signal.includes('用神：妻财'))).toBe(
      true,
    )
    expect(fallback.divinationBasis.explanation).toContain('财运资源与收益边界')

    const model = buildSpecializedReportModel(
      {
        intake: {
          category: 'wealth',
          question: '这笔收益机会现在适合跟进吗',
          background: '',
          focusAreas: [],
        },
        recommendation: { method: 'liuyao', label: '六爻占问', reason: '', alternatives: [] },
        divinationData: { ...chart, useGod },
      },
      {
        ...baseReport,
        summary: { ...baseReport.summary, title: '财运机会判断' },
        divinationBasis: {
          ...baseReport.divinationBasis,
          coreSignals: fallback.divinationBasis.coreSignals,
        },
      },
    )

    expect(model.resultCard?.items.some((item) => item.label === '用神' && item.value.includes('妻财'))).toBe(
      true,
    )
    expect(model.actionLinks[0]?.plainLanguage).toMatch(/用神|妻财|白话/)
    expect(model.translation?.text).toContain('财运资源与收益边界')
  })

  it('maps dream category to 父母 into fallback signals', () => {
    const chart = generatePlumBlossomHexagram(
      2024,
      11,
      2,
      9,
      '这个梦在提醒什么未完成的事',
      new Date(2024, 10, 2, 9, 0, 0),
    )
    const useGod = selectUseGod({
      category: 'dream',
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })
    expect(useGod.relation).toBe('父母')

    const fallback = buildFallbackReport(
      {
        category: 'dream',
        question: '这个梦在提醒什么未完成的事',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { ...chart, useGod },
    )
    expect(fallback.divinationBasis.coreSignals.some((signal) => signal.includes('用神：父母'))).toBe(true)
  })

  it('maps relationship category to 妻财 and career/fortune to 官鬼', () => {
    const relationshipChart = generatePlumBlossomHexagram(
      2024,
      9,
      12,
      11,
      '这段关系现在适合主动吗',
      new Date(2024, 8, 12, 11, 0, 0),
    )
    const relationshipUseGod = selectUseGod({
      category: 'relationship',
      worldYao: relationshipChart.worldYao,
      responseYao: relationshipChart.responseYao,
      sixRelations: relationshipChart.sixRelations,
    })
    expect(relationshipUseGod.relation).toBe('妻财')

    const careerChart = generatePlumBlossomHexagram(
      2024,
      10,
      3,
      14,
      '这个岗位调整现在适合推进吗',
      new Date(2024, 9, 3, 14, 0, 0),
    )
    const careerUseGod = selectUseGod({
      category: 'career',
      worldYao: careerChart.worldYao,
      responseYao: careerChart.responseYao,
      sixRelations: careerChart.sixRelations,
    })
    expect(careerUseGod.relation).toBe('官鬼')

    const fortuneUseGod = selectUseGod({
      category: 'fortune',
      worldYao: careerChart.worldYao,
      responseYao: careerChart.responseYao,
      sixRelations: careerChart.sixRelations,
    })
    expect(fortuneUseGod.relation).toBe('官鬼')

    const careerFallback = buildFallbackReport(
      {
        category: 'career',
        question: '这个岗位调整现在适合推进吗',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { ...careerChart, useGod: careerUseGod },
    )
    expect(careerFallback.divinationBasis.coreSignals.some((signal) => signal.includes('用神：官鬼'))).toBe(
      true,
    )
  })
})
