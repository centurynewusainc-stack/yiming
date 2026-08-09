import { describe, expect, it } from 'vitest'

import { mergeProgramBasis } from './service'
import type { ConsultationReport } from './types'

const baseReport = (signals: string[], explanation = '模型解释'): ConsultationReport =>
  ({
    summary: { title: 't', conclusion: 'c', confidence: '中等' },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: signals,
      explanation,
    },
    situation: {
      currentState: '',
      hiddenFactors: [],
      opportunity: '',
      obstacle: '',
    },
    riskWarnings: [],
    actionPlan: { immediate: [], shortTerm: [], avoid: [] },
    timeline: { sevenDays: '七天', thirtyDays: '', ninetyDays: '' },
    followUpSuggestions: [],
  }) as ConsultationReport

describe('mergeProgramBasis', () => {
  it('retains structured fallback references when the AI report has none', () => {
    const fallback = {
      ...baseReport(['六爻占问', '用神：应爻']),
      knowledgeReferences: [{
        topicId: 'liuyao.yingqi-window',
        version: 'version-1',
        title: '六爻应期窗口',
        matchReason: '程序盘面信号匹配该主题',
      }],
    }

    const merged = mergeProgramBasis(baseReport(['六爻占问']), fallback)

    expect(merged.knowledgeReferences).toEqual(fallback.knowledgeReferences)
  })

  it('keeps chart program signals ahead of knowledge basis when capping at five', () => {
    const fallback = baseReport(
      [
        '六爻占问',
        '用神：应爻',
        '应期窗口：7天',
        '变爻：回头克',
        '知识依据：liuyao.yingqi-window',
      ],
      '程序用神取应爻。',
    )
    const ai = baseReport(['六爻占问', '动爻日辰：日辰克动爻', '空话信号'], '模型解释')

    const merged = mergeProgramBasis(ai, fallback)

    expect(merged.divinationBasis.coreSignals).toContain('用神：应爻')
    expect(merged.divinationBasis.coreSignals).toContain('动爻日辰：日辰克动爻')
    expect(merged.divinationBasis.coreSignals.length).toBeLessThanOrEqual(5)
    // 满额时知识依据可被挤掉，盘面优先
    const hasKnowledge = merged.divinationBasis.coreSignals.some((signal) =>
      signal.includes('知识依据'),
    )
    const chartCount = merged.divinationBasis.coreSignals.filter(
      (signal) => signal.includes('用神') || signal.includes('应期') || signal.includes('变爻') || signal.includes('动爻'),
    ).length
    expect(chartCount).toBeGreaterThanOrEqual(3)
    if (merged.divinationBasis.coreSignals.length === 5 && hasKnowledge) {
      expect(merged.divinationBasis.coreSignals[4]).toMatch(/知识依据/)
    }
  })

  it('drops blank program shells from merged basis and skips merge when only shells exist', () => {
    const fallbackOnlyShells = baseReport(['六爻占问', '伏吟：', '世应六冲：', '门迫：'], '程序伏吟。')
    const ai = baseReport(['六爻占问', '模型补充'], '模型解释')

    expect(mergeProgramBasis(ai, fallbackOnlyShells).divinationBasis.coreSignals).toEqual([
      '六爻占问',
      '模型补充',
    ])

    const dirtyAi = baseReport(['六爻占问', '用神：—', '伏吟：'], '模型解释')
    expect(mergeProgramBasis(dirtyAi, fallbackOnlyShells).divinationBasis.coreSignals).toEqual(['六爻占问'])
    expect(mergeProgramBasis(dirtyAi, fallbackOnlyShells).divinationBasis.coreSignals).not.toContain('用神：—')

    const fallback = baseReport(
      ['六爻占问', '伏吟：', '世应六冲：', '用神：应爻', '应期窗口：7天'],
      '程序用神取应爻。',
    )
    const merged = mergeProgramBasis(ai, fallback)

    expect(merged.divinationBasis.coreSignals).toContain('用神：应爻')
    expect(merged.divinationBasis.coreSignals).toContain('应期窗口：7天')
    expect(merged.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^伏吟：\s*$/),
        expect.stringMatching(/^世应六冲：\s*$/),
        expect.stringMatching(/^门迫：\s*$/),
      ]),
    )
  })

  it('drops stale knowledge framework slugs from merged basis', () => {
    const fallback = baseReport(
      ['六爻占问', '用神：应爻', '知识框架：liuyao.yingqi-window'],
      '程序用神取应爻。',
    )
    const ai = baseReport(['六爻占问', '模型补充'], '模型解释')

    const merged = mergeProgramBasis(ai, fallback)

    expect(merged.divinationBasis.coreSignals).toContain('用神：应爻')
    expect(merged.divinationBasis.coreSignals.join(' ')).not.toContain('liuyao.yingqi-window')
    expect(merged.divinationBasis.coreSignals).not.toContain('知识框架：liuyao.yingqi-window')
  })
})
