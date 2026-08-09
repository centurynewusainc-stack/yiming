import { describe, expect, it } from 'vitest'
import { buildConsultationSyncPayload, shouldSyncConsultationThread } from './recordSync'
import type { ConsultationThread } from './types'

const makeThread = (): ConsultationThread => ({
  id: 'thread_sync',
    intake: {
      category: 'relationship',
      question: '我和前任还有机会复合吗？这句原问题不应直接同步',
      background: '详细背景也不应直接同步',
      focusAreas: ['行动建议'],
      preferredStyle: 'gentle',
    },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '测试推荐',
    alternatives: [],
  },
  divinationData: {
    originalHexagram: { name: '泽火革' },
    changedHexagram: { name: '雷火丰' },
    movingLines: [2, 5],
    worldYao: 3,
    responseYao: 6,
  },
  freeReport: {
    summary: {
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制'],
      explanation: '免费版依据。',
    },
    situation: {
      currentState: '关系仍在观察期。',
      hiddenFactors: ['对方态度未明'],
      opportunity: '可以低频试探。',
      obstacle: '急于确认会增加压力。',
    },
    riskWarnings: ['不要高频联系。'],
    actionPlan: {
      immediate: ['先稳定情绪。'],
      shortTerm: ['选择低压力窗口联系。'],
      avoid: ['避免逼问结果。'],
    },
    timeline: {
      sevenDays: '七天内先观察。',
      thirtyDays: '三十天内看互动反馈。',
      ninetyDays: '九十天内再决定是否继续投入。',
    },
    followUpSuggestions: ['我该主动吗？'],
  },
  fullReport: {
    summary: {
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制', '应爻不稳'],
      explanation: '完整依据。',
    },
    situation: {
      currentState: '关系仍在观察期。',
      hiddenFactors: ['对方态度未明'],
      opportunity: '可以低频试探。',
      obstacle: '急于确认会增加压力。',
    },
    riskWarnings: ['不要高频联系。'],
    actionPlan: {
      immediate: ['先稳定情绪。'],
      shortTerm: ['选择低压力窗口联系。'],
      avoid: ['避免逼问结果。'],
    },
    timeline: {
      sevenDays: '七天内先观察。',
      thirtyDays: '三十天内看互动反馈。',
      ninetyDays: '九十天内再决定是否继续投入。',
    },
    followUpSuggestions: ['我该主动吗？'],
  },
  isUnlocked: true,
  followUpsRemaining: 2,
  messages: [],
  createdAt: 1000,
  updatedAt: 2000,
})

describe('buildConsultationSyncPayload', () => {
  it('creates a minimal list item and detail payload from a thread', () => {
    const payload = buildConsultationSyncPayload('anon_demo', makeThread())

    expect(payload.ownerId).toBe('anon_demo')
    expect(payload.thread.threadId).toBe('thread_sync')
    expect(payload.thread.method).toBe('liuyao')
    expect(payload.thread.preferredStyle).toBe('gentle')
    expect(payload.thread.updatedAt).toBe(2000)
    expect(payload.thread.title).toBe('一份感情关系咨询摘要')
    expect(payload.thread.summary).toContain('当前仍有牵连，但不宜急推关系')
    expect(payload.thread.summary).toContain('议题行动')
    expect(payload.thread.summary).toMatch(/小互动|冷热|摊牌|关系终局/)
    expect(payload.thread.detail.verdict).toBeDefined()
    expect(payload.thread.detail.resultCard).toBeDefined()
    expect(payload.thread.detail.whyThisMatters).toBeDefined()
    expect(payload.thread.detail.actionLinks).toHaveLength(3)
    expect(payload.thread.detail.timing.reasons[0]).toMatch(/低压力互动|互动试探/)
    expect(payload.thread.detail.warnings.length).toBeGreaterThan(0)
    expect(JSON.stringify(payload)).not.toContain('详细背景也不应直接同步')
    expect(JSON.stringify(payload)).not.toContain('我和前任还有机会复合吗？这句原问题不应直接同步')
  })

  it('strips knowledge basis snippets from sync title before upload', () => {
    const thread = makeThread()
    thread.fullReport = {
      ...thread.fullReport,
      summary: {
        ...thread.fullReport.summary,
        title: '一份摘要。知识依据：liuyao.yingqi-window',
      },
    }

    const payload = buildConsultationSyncPayload('anon_demo', thread)

    expect(payload.thread.title).toBe('一份摘要。')
    expect(payload.thread.title).not.toMatch(/知识依据/)
  })

  it('falls back punctuation-only sync title before upload', () => {
    const thread = makeThread()
    thread.fullReport = {
      ...thread.fullReport,
      summary: {
        ...thread.fullReport.summary,
        title: '—',
        conclusion: '···',
      },
    }
    thread.intake = {
      ...thread.intake,
      question: '—',
    }

    const payload = buildConsultationSyncPayload('anon_demo', thread)

    expect(payload.thread.title).toBe('咨询记录')
    expect(payload.thread.summary).toContain('议题行动')
    expect(payload.thread.summary).not.toMatch(/^—/)
  })
})

describe('shouldSyncConsultationThread', () => {
  it('returns false for permanently skipped bazi charts', () => {
    const thread = makeThread()
    thread.recommendation.method = 'bazi'
    thread.divinationData = { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' }
    expect(shouldSyncConsultationThread(thread)).toBe(false)
  })

  it('returns true for non-skipped methods', () => {
    expect(shouldSyncConsultationThread(makeThread())).toBe(true)
  })
})
