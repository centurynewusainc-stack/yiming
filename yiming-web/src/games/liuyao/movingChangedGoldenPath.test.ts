import { describe, expect, it } from 'vitest'

import { buildSpecializedReportModel } from '../../consultation/specializedReport'
import type { ConsultationReport } from '../../consultation/types'
import { generatePlumBlossomHexagram } from './logic'
import { selectUseGod } from './useGod'
import { suggestYingQiHints } from './yingQi'

const report: ConsultationReport = {
  summary: {
    title: '事业推进判断',
    conclusion: '先看动爻与日辰互动，再决定是否加码。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['用神：官鬼（3爻）', '动爻提示变化', '应期窗口：7天'],
    explanation: '程序用神与应期摘要。',
  },
  situation: {
    currentState: '局势仍在变化。',
    hiddenFactors: ['外部反馈未完全显现'],
    opportunity: '适合小范围验证。',
    obstacle: '不宜一次加码。',
  },
  riskWarnings: ['不要把应期窗口写成精确日期'],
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

describe('liuyao moving/changed golden path into specialized report', () => {
  it('maps program moving/changed fields into plain-language action links', () => {
    const chart = generatePlumBlossomHexagram(
      2024,
      7,
      21,
      14,
      '事业是否适合推进',
      new Date(2024, 6, 21, 14, 0, 0),
    )
    const useGod = selectUseGod({
      category: 'career',
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })
    const yingQi = suggestYingQiHints({
      movingLines: chart.movingLines,
      dayBranch: chart.dayBranch,
      monthBranch: chart.monthBranch,
      useGodPositions: useGod.yaoPositions,
    })

    expect(chart.movingRelations?.length).toBeGreaterThan(0)
    expect(chart.changedRelations?.length).toBeGreaterThan(0)

    const model = buildSpecializedReportModel(
      {
        recommendation: { method: 'liuyao', label: '六爻占问', reason: '', alternatives: [] },
        divinationData: { ...chart, useGod, yingQi },
      },
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          coreSignals: [
            `用神：${useGod.relation}（${useGod.yaoPositions.join('爻、')}爻）`,
            `动爻日辰：${chart.movingRelations?.[0]?.relation ?? '变化'}`,
            `应期窗口：${yingQi.primaryWindow}`,
          ],
        },
      },
    )

    expect(model.resultCard?.items.some((item) => item.label === '动爻日辰')).toBe(true)
    expect(model.resultCard?.items.some((item) => item.label === '变爻回头')).toBe(true)
    expect(model.translation.text).toMatch(/用神|回头|日辰|应期|窗口/)
    expect(model.actionLinks[0]?.plainLanguage).toMatch(/用神|白话/)
    expect(model.actionLinks.some((link) => /回头|日辰|应期|白话/.test(link.plainLanguage))).toBe(true)
  })
})
