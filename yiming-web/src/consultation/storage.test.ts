import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CONSULTATION_THREADS_STORAGE_KEY,
  LEGACY_CONSULTATION_THREADS_STORAGE_KEY,
  clearConsultationThreads,
  deleteConsultationThread,
  getConsultationThread,
  getConsultationThreads,
  saveConsultationThread,
} from './storage'
import { buildFallbackReport, LOCKED_REPORT_SECTIONS } from './reportTemplate'
import type { ConsultationReport, ConsultationThread } from './types'

const createLocalStorage = (): Storage => {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  }
}

const STORAGE_KEY = CONSULTATION_THREADS_STORAGE_KEY

Object.defineProperty(globalThis, 'localStorage', {
  value: createLocalStorage(),
})

const report: ConsultationReport = {
  summary: {
    title: '事业选择分析',
    conclusion: '当前适合稳中推进，先验证机会质量再做决定。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'qimen',
    methodLabel: '奇门决策',
    coreSignals: ['问题明确', '背景充分', '关注时机'],
    explanation: '以奇门决策观察行动窗口与选项取舍。',
  },
  situation: {
    currentState: '机会正在形成，但仍需核实关键条件。',
    hiddenFactors: ['对方承诺可能不完整', '资源配置需要确认'],
    opportunity: '适合通过小范围试探确认真实空间。',
    obstacle: '避免在信息不足时过早承诺。',
  },
  riskWarnings: ['不要只听口头承诺', '避免短期情绪推动重大决定'],
  actionPlan: {
    immediate: ['列出必须确认的条件', '安排一次具体沟通'],
    shortTerm: ['比较两个选项的成本收益', '保留当前稳定现金流'],
    avoid: ['仓促辞职', '忽略合同细节'],
  },
  timeline: {
    sevenDays: '适合收集信息和确认边界。',
    thirtyDays: '可根据反馈决定是否推进。',
    ninetyDays: '若条件稳定，再考虑正式切换。',
  },
  followUpSuggestions: ['对方最关键的真实诉求是什么？', '哪一个时间点更适合推进？'],
}

const makeThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => ({
  id: 'thread-1',
  intake: {
    category: 'career',
    question: '现在是否适合换工作？',
    background: '目前有一个新机会，但还不确定稳定性。',
    focusAreas: ['时机', '风险'],
    urgency: 'medium',
    birthInfo: {
      gender: 'female',
      birthDate: '1992-08-18',
      birthTime: '09:30',
      birthPlace: '杭州',
    },
    preferredStyle: 'professional',
  },
  recommendation: {
    method: 'qimen',
    label: '奇门决策',
    reason: '事业选择、项目决策与时机判断适合用奇门决策。',
    alternatives: [
      {
        method: 'liuyao',
        label: '六爻占问',
        reason: '如果想验证某个选项的短期结果，可用六爻占问。',
      },
    ],
  },
  divinationData: {
    palace: '乾',
    signal: '开门',
  },
  freeReport: report,
  fullReport: report,
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [
    {
      id: 'message-1',
      role: 'user',
      content: '现在是否适合换工作？',
      createdAt: 1000,
    },
  ],
  createdAt: 1000,
  updatedAt: 1000,
  ...overrides,
})

describe('consultation thread storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves threads in newest-first order', () => {
    saveConsultationThread(makeThread({ id: 'older', updatedAt: 1000 }))
    saveConsultationThread(makeThread({ id: 'newer', updatedAt: 3000 }))
    saveConsultationThread(makeThread({ id: 'middle', updatedAt: 2000 }))

    expect(getConsultationThreads().map((thread) => thread.id)).toEqual(['newer', 'middle', 'older'])
  })

  it('returns an empty list for corrupted JSON', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    localStorage.setItem(STORAGE_KEY, '{not-json')

    expect(getConsultationThreads()).toEqual([])
    expect(warnSpy).toHaveBeenCalledWith('Failed to parse consultation threads from localStorage.', expect.any(SyntaxError))
    warnSpy.mockRestore()
  })

  it('returns an empty list when localStorage.getItem throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const originalGetItem = localStorage.getItem
    localStorage.getItem = () => {
      throw new Error('blocked')
    }

    expect(getConsultationThreads()).toEqual([])
    expect(warnSpy).toHaveBeenCalledWith('Failed to read consultation threads from localStorage.', expect.any(Error))

    localStorage.getItem = originalGetItem
    warnSpy.mockRestore()
  })

  it('returns an empty list for non-array JSON', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: 'thread-1' }))

    expect(getConsultationThreads()).toEqual([])
  })

  it('filters malformed entries from persisted threads', () => {
    const validThread = makeThread({ id: 'valid', updatedAt: 2000 })
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: 'missing-required-fields', updatedAt: 3000 },
        null,
        validThread,
        makeThread({ id: '', updatedAt: 4000 }),
        makeThread({ id: 'bad-updated-at', updatedAt: Number.NaN }),
      ]),
    )

    expect(getConsultationThreads()).toEqual([validThread])
  })

  it('filters entries with malformed intake, recommendation, or report structures', () => {
    const validThread = makeThread({ id: 'valid', updatedAt: 2000 })
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        makeThread({ id: 'bad-category', intake: { ...validThread.intake, category: 'other' as never } }),
        makeThread({ id: 'bad-focus', intake: { ...validThread.intake, focusAreas: ['时机', 1] as never } }),
        makeThread({ id: 'bad-method', recommendation: { ...validThread.recommendation, method: 'tarot' as never } }),
        makeThread({
          id: 'bad-alternative-method',
          recommendation: {
            ...validThread.recommendation,
            alternatives: [{ method: 'tarot' as never, label: '塔罗', reason: '不支持的方法' }],
          },
        }),
        makeThread({ id: 'bad-report-summary', freeReport: { ...report, summary: { ...report.summary, title: 12 as never } } }),
        makeThread({
          id: 'bad-report-action-plan',
          fullReport: { ...report, actionPlan: { ...report.actionPlan, immediate: ['确认', false] as never } },
        }),
        validThread,
      ]),
    )

    expect(getConsultationThreads()).toEqual([validThread])
  })

  it('replaces a saved thread with the same id instead of duplicating it', () => {
    saveConsultationThread(makeThread({ id: 'same', updatedAt: 1000, followUpsRemaining: 1 }))
    saveConsultationThread(makeThread({ id: 'same', updatedAt: 2000, followUpsRemaining: 0 }))

    expect(getConsultationThreads()).toEqual([makeThread({ id: 'same', updatedAt: 2000, followUpsRemaining: 0 })])
  })

  it('returns false when localStorage.setItem throws while saving', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const originalSetItem = localStorage.setItem
    localStorage.setItem = () => {
      throw new Error('quota exceeded')
    }

    try {
      expect(saveConsultationThread(makeThread())).toBe(false)
      expect(getConsultationThreads()).toEqual([])
      expect(warnSpy).toHaveBeenCalledWith('Failed to save consultation threads to localStorage.', expect.any(Error))
    } finally {
      localStorage.setItem = originalSetItem
      warnSpy.mockRestore()
    }
  })

  it('keeps at most 100 threads', () => {
    Array.from({ length: 101 }, (_, index) =>
      saveConsultationThread(makeThread({ id: `thread-${index}`, createdAt: index, updatedAt: index })),
    )

    const threads = getConsultationThreads()
    expect(threads).toHaveLength(100)
    expect(threads[0]?.id).toBe('thread-100')
    expect(threads.at(-1)?.id).toBe('thread-1')
  })

  it('deletes the target thread', () => {
    saveConsultationThread(makeThread({ id: 'keep', updatedAt: 1000 }))
    saveConsultationThread(makeThread({ id: 'remove', updatedAt: 2000 }))

    deleteConsultationThread('remove')

    expect(getConsultationThreads().map((thread) => thread.id)).toEqual(['keep'])
  })

  it('clears all threads', () => {
    saveConsultationThread(makeThread())

    clearConsultationThreads()

    expect(getConsultationThreads()).toEqual([])
  })

  it('does not throw when localStorage.removeItem throws while clearing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const originalRemoveItem = localStorage.removeItem
    localStorage.removeItem = () => {
      throw new Error('blocked')
    }

    try {
      expect(() => clearConsultationThreads()).not.toThrow()
      expect(warnSpy).toHaveBeenCalledWith('Failed to clear consultation threads from localStorage.', expect.any(Error))
    } finally {
      localStorage.removeItem = originalRemoveItem
      warnSpy.mockRestore()
    }
  })

  it('returns null for a missing thread and the object when present', () => {
    const thread = makeThread({ id: 'present' })

    expect(getConsultationThread('present')).toBeNull()

    saveConsultationThread(thread)

    expect(getConsultationThread('present')).toEqual(thread)
  })

  it('prevents locked report sections from being mutated at runtime', () => {
    const initialLength = LOCKED_REPORT_SECTIONS.length

    expect(() => (LOCKED_REPORT_SECTIONS as unknown as string[]).push('额外章节')).toThrow()
    expect(LOCKED_REPORT_SECTIONS).toHaveLength(initialLength)
  })

  it('builds the professional fallback report from the plan template fields', () => {
    const fallbackReport = buildFallbackReport(
      { ...makeThread().intake, question: '  现在是否适合换工作？  ' },
      'qimen',
      { ignored: true },
    )

    expect(fallbackReport.summary).toEqual({
      title: '现在是否适合换工作？',
      conclusion: '当前事业发展议题仍有变化空间，适合先找对入口，再根据反馈推进。',
      confidence: '中等',
    })
    expect(fallbackReport.divinationBasis.coreSignals).toEqual(['奇门决策'])
    expect(fallbackReport.divinationBasis.coreSignals).not.toContain('问题背景')
    expect(fallbackReport.divinationBasis.coreSignals).not.toContain('当前时间信息')
    expect(fallbackReport.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(
      false,
    )
    expect(fallbackReport.divinationBasis.explanation).toBe(
      '本次以奇门决策作为分析框架，结合你的问题背景和当前局势，先判断事情所处阶段，再转化为现实建议。',
    )

    const fallbackWithoutQuestion = buildFallbackReport({ ...makeThread().intake, question: '   ' }, 'qimen', null)
    expect(fallbackWithoutQuestion.summary.title).toBe('本次咨询报告')

    const pollutedTitle = buildFallbackReport(
      {
        ...makeThread().intake,
        question: '现在是否适合换工作？知识依据：qimen.action-window',
      },
      'qimen',
      null,
    )
    expect(pollutedTitle.summary.title).toBe('现在是否适合换工作？')
    expect(pollutedTitle.summary.title).not.toContain('知识依据：')
  })

  it('migrates legacy consultation threads key to yiming key', () => {
    const thread = makeThread()
    localStorage.setItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY, JSON.stringify([thread]))

    expect(getConsultationThreads()).toHaveLength(1)
    expect(getConsultationThread(thread.id)?.id).toBe(thread.id)
    expect(localStorage.getItem(CONSULTATION_THREADS_STORAGE_KEY)).toBeTruthy()
    expect(localStorage.getItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY)).toBeNull()
  })

  it('sanitizes punctuation-only intake fields when loading stored threads', () => {
    const thread = makeThread({
      intake: {
        category: 'career',
        question: '————',
        background: '····',
        focusAreas: ['———', '时机', '风险'],
        urgency: 'medium',
        birthInfo: {
          gender: 'female',
          birthDate: '1992-08-18',
          birthTime: '09:30',
          birthPlace: '——',
        },
      },
    })
    localStorage.setItem(STORAGE_KEY, JSON.stringify([thread]))

    const loaded = getConsultationThread(thread.id)
    expect(loaded?.intake.question).toBe('咨询问题')
    expect(loaded?.intake.background).toBe('')
    expect(loaded?.intake.focusAreas).toEqual(['时机', '风险'])
    expect(loaded?.intake.birthInfo?.birthPlace).toBeUndefined()
    expect(loaded?.intake.birthInfo?.birthDate).toBe('1992-08-18')
  })

  it('sanitizes punctuation-only intake fields when saving threads', () => {
    const saved = saveConsultationThread(
      makeThread({
        intake: {
          category: 'career',
          question: '现在是否适合换工作？',
          background: '————',
          focusAreas: ['····', '时机'],
          urgency: 'medium',
        },
      }),
    )
    expect(saved).toBe(true)
    const loaded = getConsultationThread('thread-1')
    expect(loaded?.intake.background).toBe('')
    expect(loaded?.intake.focusAreas).toEqual(['时机'])
  })
})
