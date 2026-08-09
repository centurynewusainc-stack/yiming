import { describe, expect, it } from 'vitest'

import { buildRecordListSummary, ensureSummaryCategoryAction, ensureSummaryProgramHint, resolveRecordDisplayExplanation, resolveRecordSummarySignals } from './recordSummary'
import type { ConsultationThread } from './types'

const makeThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread =>
  ({
    id: 'thread_summary',
    intake: {
      category: 'wealth',
      question: '这笔收益适合跟进吗',
      background: '',
      focusAreas: [],
    },
    recommendation: {
      method: 'liuyao',
      label: '六爻占问',
      reason: '',
      alternatives: [],
    },
    divinationData: null,
    freeReport: {
      summary: {
        title: '财富测试',
        conclusion: '当前财富规划议题仍有变化空间，适合先稳住节奏再看反馈。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'liuyao',
        methodLabel: '六爻占问',
        coreSignals: [],
        explanation: '',
      },
      situation: {
        currentState: '',
        hiddenFactors: [],
        opportunity: '',
        obstacle: '',
      },
      riskWarnings: [],
      actionPlan: { immediate: [], shortTerm: [], avoid: [] },
      timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
      followUpSuggestions: [],
    },
    fullReport: {
      summary: {
        title: '财富测试',
        conclusion: '当前财富规划议题仍有变化空间，适合先稳住节奏再看反馈。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'liuyao',
        methodLabel: '六爻占问',
        coreSignals: [],
        explanation: '',
      },
      situation: {
        currentState: '',
        hiddenFactors: [],
        opportunity: '',
        obstacle: '',
      },
      riskWarnings: [],
      actionPlan: { immediate: [], shortTerm: [], avoid: [] },
      timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
      followUpSuggestions: [],
    },
    isUnlocked: false,
    followUpsRemaining: 0,
    messages: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }) as ConsultationThread

describe('buildRecordListSummary', () => {
  it('combines short conclusion with category action tip', () => {
    const summary = buildRecordListSummary(makeThread())
    expect(summary).toContain('议题行动')
    expect(summary).toMatch(/收益|止损|观察窗口|重仓/)
  })

  it('appends first program hint when coreSignals include program markers', () => {
    const summary = buildRecordListSummary(
      makeThread({
        divinationData: {
          originalHexagram: { name: '泽火革' },
          changedHexagram: { name: '雷火丰' },
          movingLines: [2, 5],
          worldYao: 3,
          responseYao: 6,
          useGod: { relation: '应爻', yaoPositions: [6] },
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['空话', '用神：应爻', '应期窗口：7天'],
            explanation: '',
          },
        },
      }),
    )
    expect(summary).toContain('程序线索：用神：应爻')
    expect(summary).toContain('议题行动')
  })

  it('falls back to knowledge framework when only knowledge basis exists', () => {
    const summary = buildRecordListSummary(
      makeThread({
        divinationData: {
          originalHexagram: { name: '泽火革' },
          changedHexagram: { name: '雷火丰' },
          movingLines: [2, 5],
          worldYao: 3,
          responseYao: 6,
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['知识依据：liuyao.yingqi-window'],
            explanation: '',
          },
        },
      }),
    )
    expect(summary).toContain('知识框架：应期观察窗口')
    expect(summary).not.toContain('知识依据：')
  })

  it('skips blank dream/palmistry program shells when picking list hint', () => {
    const summary = buildRecordListSummary(
      makeThread({
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'zhougong',
            methodLabel: '周公解梦',
            coreSignals: ['核心意象：', '梦境主题：   ', '情绪底色：'],
            explanation: '',
          },
        },
      }),
    )
    expect(summary).not.toContain('程序线索：核心意象')
    expect(summary).not.toContain('程序线索：梦境主题')
    expect(summary).toContain('议题行动')
  })

  it('does not invent list program hints for empty palmistry charts', () => {
    const summary = buildRecordListSummary(
      makeThread({
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '',
          alternatives: [],
        },
        divinationData: { notes: '无掌图，仅边界提醒' },
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '手相测试',
            conclusion: '当前尚无实质主线信号，先补齐掌图或主线描述再解读。',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'palmistry',
            methodLabel: '手相分析',
            coreSignals: ['手相分析', '生命线：', '智慧线：—'],
            explanation: '',
          },
        },
      }),
    )
    expect(summary).not.toContain('程序线索：')
    expect(summary).not.toMatch(/生命线|智慧线|感情线|掌纹整体/)
    expect(summary).toContain('议题行动')
  })

  it('does not append polluted AI program hints for bare liuyao chart shells', () => {
    const summary = buildRecordListSummary(
      makeThread({
        divinationData: { question: '测试问题' },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
            explanation: '',
          },
        },
        fullReport: {
          ...makeThread().fullReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
            explanation: '',
          },
        },
      }),
    )
    expect(summary).not.toContain('程序线索：用神')
    expect(summary).not.toMatch(/妻财|应期窗口/)
    expect(summary).toContain('议题行动')
  })

  it('recomputes program hints from chart when fullReport only has blank shells', () => {
    const thread = makeThread({
      divinationData: {
        originalHexagram: { name: '泽火革' },
        changedHexagram: { name: '雷火丰' },
        movingLines: [2, 5],
        worldYao: 3,
        responseYao: 6,
        useGod: { relation: '妻财', yaoPositions: [3] },
      },
      freeReport: {
        ...makeThread().freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
          explanation: '污染说明。知识依据：liuyao.yingqi-window',
        },
      },
    })

    const signals = resolveRecordSummarySignals(thread)
    expect(signals.some((signal) => signal.includes('用神'))).toBe(true)
    expect(signals.some((signal) => signal.includes('伏吟：'))).toBe(false)
    expect(signals.some((signal) => signal.includes('核心意象：'))).toBe(false)

    const summary = buildRecordListSummary(thread)
    expect(summary).toMatch(/程序线索：用神/)
    expect(summary).not.toContain('伏吟：')
    expect(summary).not.toContain('核心意象：')
    expect(summary).not.toContain('知识依据：')

    expect(resolveRecordDisplayExplanation(thread)).not.toContain('污染说明')
    expect(resolveRecordDisplayExplanation(thread)).not.toContain('知识依据：')
  })

  it('strips knowledge basis snippets from conclusion before truncating', () => {
    const summary = buildRecordListSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '判断',
            conclusion: '先看反馈再决定。知识依据：liuyao.yingqi-window',
            confidence: '中等',
          },
        },
      }),
    )
    expect(summary).toContain('先看反馈再决定。')
    expect(summary).not.toContain('知识依据：')
    expect(summary).not.toContain('liuyao.yingqi-window')
  })

  it('omits punctuation-only conclusions from list summary', () => {
    const summary = buildRecordListSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '判断',
            conclusion: '—',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['用神：应爻'],
            explanation: '',
          },
        },
        divinationData: {
          useGod: { name: '妻财', yao: 3 },
          worldYao: 3,
          responseYao: 4,
          yaoBranches: ['子', '丑', '寅', '卯', '辰', '巳'],
        },
      }),
    )
    expect(summary).not.toMatch(/^—/)
    expect(summary).not.toContain('结论：—')
    expect(summary).toContain('议题行动')
  })
})

describe('ensureSummaryCategoryAction', () => {
  it('appends category action when cloud summary lacks it', () => {
    const enriched = ensureSummaryCategoryAction('后端结论', 'relationship')
    expect(enriched).toContain('后端结论')
    expect(enriched).toContain('议题行动')
    expect(enriched).toMatch(/互动|态度|摊牌/)
  })

  it('keeps existing action tip and skips unknown category', () => {
    expect(ensureSummaryCategoryAction('已有 议题行动：先观察', 'wealth')).toBe('已有 议题行动：先观察')
    expect(ensureSummaryCategoryAction('后端结论', 'unknown')).toBe('后端结论')
    expect(ensureSummaryCategoryAction('', 'wealth')).toBeNull()
    expect(ensureSummaryCategoryAction('—', 'wealth')).toBeNull()
  })

  it('replaces blank punctuation category action embeds', () => {
    const enriched = ensureSummaryCategoryAction('后端结论 议题行动：—', 'relationship')
    expect(enriched).toContain('后端结论')
    expect(enriched).toContain('议题行动：')
    expect(enriched).not.toMatch(/议题行动：—/)
    expect(enriched).toMatch(/议题行动：.+/)
  })
})

describe('ensureSummaryProgramHint', () => {
  it('appends program hint when cloud summary lacks it', () => {
    const enriched = ensureSummaryProgramHint('后端结论', ['空话', '用神：应爻', '应期窗口：7天'])
    expect(enriched).toContain('后端结论')
    expect(enriched).toContain('程序线索：用神：应爻')
  })

  it('keeps existing program hint and skips empty signals', () => {
    expect(ensureSummaryProgramHint('已有 程序线索：用神：妻财', ['应期窗口：7天'])).toBe(
      '已有 程序线索：用神：妻财',
    )
    expect(ensureSummaryProgramHint('后端结论', ['空话'])).toBe('后端结论')
    expect(ensureSummaryProgramHint('', ['用神：应爻'])).toBeNull()
    expect(ensureSummaryProgramHint('—', ['用神：应爻'])).toBeNull()
  })

  it('falls back to knowledge framework when only knowledge basis exists', () => {
    expect(ensureSummaryProgramHint('后端结论', ['知识依据：liuyao.yingqi-window'])).toBe(
      '后端结论 知识框架：应期观察窗口',
    )
    expect(ensureSummaryProgramHint('后端结论', ['知识框架：应期观察窗口'])).toBe(
      '后端结论 知识框架：应期观察窗口',
    )
    expect(
      ensureSummaryProgramHint('已有 知识框架：应期观察窗口', ['知识依据：liuyao.yingqi-window']),
    ).toBe('已有 知识框架：应期观察窗口')
  })

  it('replaces stale blank shell program hints baked into cloud summary', () => {
    const enriched = ensureSummaryProgramHint('后端结论 程序线索：核心意象： 议题行动：先观察', [
      '伏吟：',
      '用神：应爻',
    ])
    expect(enriched).toContain('后端结论')
    expect(enriched).toContain('程序线索：用神：应爻')
    expect(enriched).not.toContain('程序线索：核心意象：')
    expect(enriched).toContain('议题行动：先观察')
  })

  it('replaces punctuation-only program shells baked into cloud summary', () => {
    const enriched = ensureSummaryProgramHint('后端结论 程序线索：用神：— 议题行动：先观察', [
      '用神：—',
      '应期窗口：7天',
    ])
    expect(enriched).toContain('程序线索：应期窗口：7天')
    expect(enriched).not.toContain('程序线索：用神：—')
  })

  it('strips bare punctuation program embeds even when payload has no program marker', () => {
    const enriched = ensureSummaryProgramHint('后端结论 程序线索：— 议题行动：先观察', [
      '用神：应爻',
    ])
    expect(enriched).toContain('后端结论')
    expect(enriched).toContain('程序线索：用神：应爻')
    expect(enriched).not.toMatch(/程序线索：—/)
    expect(enriched).toContain('议题行动：先观察')
  })

  it('replaces stale knowledge framework slug baked into cloud summary', () => {
    const enriched = ensureSummaryProgramHint('后端结论 知识框架：liuyao.yingqi-window', [
      '知识依据：liuyao.yingqi-window',
      '用神：应爻',
    ])
    expect(enriched).toContain('程序线索：用神：应爻')
    expect(enriched).not.toContain('liuyao.yingqi-window')
  })

  it('does not backfill blank punctuation knowledge framework shells from signals', () => {
    const enriched = ensureSummaryProgramHint('后端结论 知识框架：—', ['知识框架：—', '知识依据：···'])
    expect(enriched).toContain('后端结论')
    expect(enriched).not.toMatch(/知识框架/)
    expect(ensureSummaryProgramHint('后端结论', ['知识框架：—'])).toBe('后端结论')
  })

  it('strips mid-prose blank embed shells without eating following sentence text', () => {
    const framework = ensureSummaryProgramHint('当前仍有牵连。知识框架：— 建议先观察。', [])
    expect(framework).toContain('当前仍有牵连')
    expect(framework).toContain('建议先观察')
    expect(framework).not.toMatch(/知识框架/)

    const program = ensureSummaryProgramHint('先看反馈。程序线索：—。再行动。', ['用神：应爻'])
    expect(program).toContain('先看反馈')
    expect(program).toContain('再行动')
    expect(program).toContain('程序线索：用神：应爻')
    expect(program).not.toMatch(/程序线索：—/)

    const labeled = ensureSummaryProgramHint('结论。程序线索：用神：—。继续。', ['应期窗口：7天'])
    expect(labeled).toContain('结论')
    expect(labeled).toContain('继续')
    expect(labeled).toContain('程序线索：应期窗口：7天')
    expect(labeled).not.toMatch(/用神：—/)
  })

  it('strips mid-prose blank category action shells without eating following text', () => {
    const enriched = ensureSummaryCategoryAction('结论。议题行动：—。继续观察。', 'wealth')
    expect(enriched).toContain('结论')
    expect(enriched).toContain('继续观察')
    expect(enriched).toContain('议题行动：')
    expect(enriched).not.toMatch(/议题行动：—/)
  })

  it('strips mid-prose blank embeds from list summary conclusions', () => {
    const summary = buildRecordListSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '测',
            conclusion: '当前仍有牵连。程序线索：用神：—。建议先观察。',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['用神：应爻'],
            explanation: '程序摘要',
          },
        },
      }),
    )
    expect(summary).toContain('当前仍有牵连')
    expect(summary).toContain('建议先观察')
    expect(summary).not.toMatch(/用神：—/)
    expect(summary).toMatch(/程序线索：用神：应爻|议题行动/)
  })
})
