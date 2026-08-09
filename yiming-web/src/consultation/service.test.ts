import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../masters/service', () => ({
  getTextAnalysis: vi.fn((prompt: string) => {
    const methodLabels = {
      liuyao: '六爻占问',
      qimen: '奇门决策',
      bazi: '八字命盘',
      zhougong: '周公解梦',
      palmistry: '手相分析',
    } as const
    const method = (Object.entries(methodLabels).find(([, label]) => prompt.includes(`采用方法：${label}`))?.[0] ??
      'liuyao') as keyof typeof methodLabels
    const methodLabel = methodLabels[method]

    return Promise.resolve(
      JSON.stringify({
        summary: {
          title: '测试咨询报告',
          conclusion: '当前局势仍有变化空间，适合先稳住节奏。',
          confidence: '中等',
        },
        divinationBasis: {
          method,
          methodLabel,
          coreSignals: [methodLabel],
          explanation: '以请求的方法作为分析框架。',
        },
        situation: {
          currentState: '当前处于观察阶段。',
          hiddenFactors: ['真实态度尚未完全显现'],
          opportunity: '适合小范围验证反馈。',
          obstacle: '避免过早摊牌。',
        },
        riskWarnings: ['避免情绪化推进。'],
        actionPlan: {
          immediate: ['先确认一个具体反馈。'],
          shortTerm: ['两到四周内复盘。'],
          avoid: ['避免催促。'],
        },
        timeline: {
          sevenDays: '未来七天适合观察。',
          thirtyDays: '三十天内看趋势。',
          ninetyDays: '九十天内判断是否调整期待。',
        },
        followUpSuggestions: ['下一步适合主动吗？'],
      }),
    )
  }),
}))

vi.mock('./reportSyncHelpers', () => ({
  syncCreatedConsultationRecord: vi.fn(),
  syncUnlockedConsultationRecord: vi.fn(),
}))

import { MEMORY_TIMELINE_STORAGE_KEY } from '../core/memoryTimeline'
import { useAppStore } from '../core/store'
import { getTextAnalysis } from '../masters/service'
import { syncCreatedConsultationRecord, syncUnlockedConsultationRecord } from './reportSyncHelpers'
import * as methodRecommendation from './methodRecommendation'
import {
  addFollowUp,
  buildFreeReportForTest,
  createConsultationThread,
  parseReportJson,
  reconcileStaleBaziConsultationThread,
  switchConsultationMethod,
  unlockConsultationThread,
} from './service'
import { buildFallbackReport } from './reportTemplate'
import { getConsultationThread, saveConsultationThread } from './storage'
import type { ConsultationIntake, ConsultationThread } from './types'
import * as storage from './storage'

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

Object.defineProperty(globalThis, 'localStorage', {
  value: createLocalStorage(),
})

const relationshipIntake: ConsultationIntake = {
  category: 'relationship',
  question: '我们还有机会复合吗？',
  background: '分开两周，对方偶尔还会联系。',
  focusAreas: ['对方态度', '近期发展'],
  urgency: 'medium',
  preferredStyle: 'professional',
}

const baziIntake: ConsultationIntake = {
  category: 'career',
  question: '未来几年我适合长期深耕现在的职业方向吗？',
  background: '想了解自己的职业底盘和长期发展节奏。',
  focusAreas: ['长期发展', '适合方向'],
  urgency: 'low',
  preferredStyle: 'professional',
  birthInfo: {
    gender: 'male',
    birthDate: '1998-05-12',
    birthTime: '14:30',
  },
}

const makeThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => ({
  id: 'thread_existing',
  intake: relationshipIntake,
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '具体关系、对方态度与近期互动适合用六爻占问。',
    alternatives: [
      {
        method: 'qimen',
        label: '奇门决策',
        reason: '如果要判断关系中的时机、行动窗口或推进策略，可用奇门决策。',
      },
    ],
  },
  divinationData: {
    method: 'liuyao',
    generatedAt: 1000,
    question: relationshipIntake.question,
  },
  freeReport: {
    summary: {
      title: relationshipIntake.question,
      conclusion: '当前局势仍有变化空间，适合先稳住节奏，再根据反馈推进。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['六爻占问'],
      explanation: '以六爻占问作为分析框架。',
    },
    situation: {
      currentState: '关系仍有观察空间。',
      hiddenFactors: ['对方真实态度尚未完全显现'],
      opportunity: '适合小范围验证反馈。',
      obstacle: '避免过早摊牌。',
    },
    riskWarnings: ['避免情绪化推进。'],
    actionPlan: {
      immediate: ['先确认一个具体反馈。'],
      shortTerm: ['两到四周内复盘。'],
      avoid: ['避免催促。'],
    },
    timeline: {
      sevenDays: '未来七天适合观察。',
      thirtyDays: '三十天内看趋势。',
      ninetyDays: '九十天内再做长期判断。',
    },
    followUpSuggestions: ['对方目前的顾虑是什么？'],
  },
  fullReport: {
    summary: {
      title: relationshipIntake.question,
      conclusion: '当前局势仍有变化空间，适合先稳住节奏，再根据反馈推进。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['六爻占问', '问题背景', '当前时间信息'],
      explanation: '以六爻占问作为完整分析框架。',
    },
    situation: {
      currentState: '关系仍有观察空间。',
      hiddenFactors: ['对方真实态度尚未完全显现', '短期情绪容易放大风险'],
      opportunity: '适合小范围验证反馈。',
      obstacle: '避免过早摊牌。',
    },
    riskWarnings: ['避免情绪化推进。', '尊重现实反馈。'],
    actionPlan: {
      immediate: ['先确认一个具体反馈。'],
      shortTerm: ['两到四周内复盘。'],
      avoid: ['避免催促。'],
    },
    timeline: {
      sevenDays: '未来七天适合观察。',
      thirtyDays: '三十天内看趋势。',
      ninetyDays: '九十天内判断是否调整期待。',
    },
    followUpSuggestions: ['对方目前的顾虑是什么？', '下一步适合主动吗？'],
  },
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1000,
  updatedAt: 1000,
  ...overrides,
})

describe('consultation service', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(syncCreatedConsultationRecord).mockReset()
    vi.mocked(syncUnlockedConsultationRecord).mockReset()
    useAppStore.setState((state) => ({
      settings: {
        ...state.settings,
        serverUrl: '',
      },
    }))
  })

  it('creates and stores a locked liuyao relationship thread', async () => {
    const thread = await createConsultationThread(relationshipIntake)
    const storedThread = getConsultationThread(thread.id)

    expect(thread.id).toMatch(/^thread_/)
    expect(thread.recommendation.method).toBe('liuyao')
    expect(thread.isUnlocked).toBe(false)
    expect(storedThread?.id).toBe(thread.id)
    expect(syncCreatedConsultationRecord).toHaveBeenCalledWith(thread)
  })

  it('merges anonymous birth profile when creating thread without intake birthInfo', async () => {
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    const thread = await createConsultationThread({
      category: 'career',
      question: '未来几年我适合长期深耕现在的职业方向吗？',
      background: '',
      focusAreas: ['长期发展'],
      preferredStyle: 'professional',
    })

    expect(thread.intake.birthInfo?.birthDate).toBe('1990-05-01')
    expect(thread.intake.birthInfo?.gender).toBe('female')
    expect(thread.recommendation.method).toBe('bazi')
    expect(thread.divinationData).not.toHaveProperty('skippedReason')
  })

  it('keeps thread creation successful when create-time sync fails', async () => {
    vi.mocked(syncCreatedConsultationRecord).mockImplementationOnce(
      () => new Promise(() => undefined),
    )

    const thread = await createConsultationThread(relationshipIntake)

    expect(thread.id).toMatch(/^thread_/)
    expect(getConsultationThread(thread.id)?.id).toBe(thread.id)
    expect(syncCreatedConsultationRecord).toHaveBeenCalledWith(thread)
  })

  it('creates raw liuyao divination data with hexagram reader fields', async () => {
    const thread = await createConsultationThread(relationshipIntake)

    expect(thread.recommendation.method).toBe('liuyao')
    expect(thread.divinationData).toMatchObject({
      originalHexagram: expect.objectContaining({
        name: expect.any(String),
      }),
      movingLines: expect.any(Array),
      worldYao: expect.any(Number),
      responseYao: expect.any(Number),
    })
  })

  it('creates zhougong dream analysis fields for dream category', async () => {
    const thread = await createConsultationThread({
      category: 'dream',
      question: '梦到旧同事来找我说话，这个梦是什么意思',
      background: '最近工作压力大',
      focusAreas: ['结果判断'],
      preferredStyle: 'professional',
    })

    expect(thread.recommendation.method).toBe('zhougong')
    expect(thread.divinationData).toMatchObject({
      dreamDescription: expect.any(String),
      keywords: expect.any(Array),
      symbolism: expect.any(Array),
      categories: expect.any(Array),
      fortune: expect.any(String),
    })
  })

  it('does not invent palmistry main-line fields without an uploaded palm image', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false }))

    const thread = await switchConsultationMethod('thread_existing', 'palmistry')

    expect(thread?.recommendation.method).toBe('palmistry')
    expect(thread?.divinationData).toMatchObject({
      lineSummary: '',
      lifeLine: '',
      headLine: '',
      heartLine: '',
      notes: expect.arrayContaining([
        expect.stringMatching(/暂无上传掌图/),
      ]),
    })
    expect(
      (thread?.divinationData as { notes?: string[] })?.notes?.some((note) =>
        note.includes('非图像识别'),
      ),
    ).toBe(true)
    expect(thread?.fullReport.summary.conclusion).toMatch(/尚无实质主线信号/)
    expect(thread?.fullReport.summary.conclusion).not.toMatch(/把掌纹主线当作节奏提醒/)
    expect(thread?.freeReport.summary.conclusion).toMatch(/尚无实质主线信号/)
  })

  it('keeps program chart summary signals on the free report', async () => {
    const thread = await createConsultationThread(relationshipIntake)

    expect(thread.freeReport.divinationBasis.coreSignals.length).toBeGreaterThanOrEqual(2)
    expect(
      thread.freeReport.divinationBasis.coreSignals.some(
        (signal) => signal.includes('用神') || signal.includes('应期'),
      ),
    ).toBe(true)
    expect(thread.freeReport.divinationBasis.explanation).toMatch(/程序|免费版/)
    expect(thread.freeReport.divinationBasis.explanation).toMatch(/^程序/)
    expect(thread.freeReport.situation.obstacle).toMatch(/完整风险拆解解锁后查看/)
    expect(thread.freeReport.situation.obstacle).not.toBe('免费版仅提示主要阻力，完整风险拆解解锁后查看。')
    expect(thread.freeReport.actionPlan.immediate[0]).toBeTruthy()
    expect(thread.freeReport.actionPlan.avoid[0]).toBeTruthy()
  })

  it('prefers program clue segment when free explanation would otherwise truncate long preamble', () => {
    const fallback = buildFallbackReport(
      {
        category: 'wealth',
        question: '这笔收益机会现在适合跟进吗',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: { relation: '妻财', yaoPositions: [4], note: '' },
      },
    )
    const paddedExplanation = `${'背景铺垫，'.repeat(40)}${fallback.divinationBasis.explanation}`
    const programStart = paddedExplanation.indexOf('程序')
    expect(programStart).toBeGreaterThan(40)
    // 与 createFreeReport 一致：从「程序」起截，保留议题消歧
    const freeSnippet = paddedExplanation.slice(programStart, programStart + 160)
    expect(freeSnippet.startsWith('程序')).toBe(true)
    expect(freeSnippet).toContain('程序用神取妻财')
    expect(freeSnippet).toContain('财运资源与收益边界')
    // 若仍从全文开头截 160，会吃掉消歧
    expect(paddedExplanation.slice(0, 160)).not.toContain('财运资源与收益边界')
  })

  it('rejects thread creation when localStorage.setItem throws', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const originalSetItem = localStorage.setItem
    localStorage.setItem = () => {
      throw new Error('quota exceeded')
    }

    try {
      await expect(createConsultationThread(relationshipIntake)).rejects.toThrow('保存咨询失败，请检查浏览器存储权限后重试')
      expect(getConsultationThread('thread_existing')).toBeNull()
      expect(warnSpy).toHaveBeenCalledWith('Failed to save consultation threads to localStorage.', expect.any(Error))
    } finally {
      localStorage.setItem = originalSetItem
      warnSpy.mockRestore()
    }
  })

  it('creates bazi divination data for valid birth information', async () => {
    const thread = await createConsultationThread(baziIntake)

    expect(thread.recommendation.method).toBe('bazi')
    expect(thread.divinationData).toEqual(expect.any(Object))
    expect(thread.divinationData).not.toHaveProperty('skippedReason')
  })

  it('uses fallback bazi data for an invalid birth date', async () => {
    const thread = await createConsultationThread({
      ...baziIntake,
      birthInfo: {
        ...baziIntake.birthInfo,
        birthDate: '1998-99-99',
      },
    })

    expect(thread.recommendation.method).not.toBe('bazi')
    expect(thread.divinationData).not.toHaveProperty('skippedReason')
  })

  it('uses fallback bazi data for an invalid birth time', async () => {
    const thread = await createConsultationThread({
      ...baziIntake,
      birthInfo: {
        ...baziIntake.birthInfo,
        birthTime: '24:00',
      },
    })

    expect(thread.recommendation.method).not.toBe('bazi')
    expect(thread.divinationData).not.toHaveProperty('skippedReason')
  })

  it('does not primary-recommend bazi for non-binary or missing gender', async () => {
    const otherGenderThread = await createConsultationThread({
      ...baziIntake,
      birthInfo: {
        ...baziIntake.birthInfo,
        gender: 'other',
      },
    })
    const missingGenderThread = await createConsultationThread({
      ...baziIntake,
      birthInfo: {
        birthDate: baziIntake.birthInfo?.birthDate,
        birthTime: baziIntake.birthInfo?.birthTime,
      },
    })

    expect(otherGenderThread.recommendation.method).not.toBe('bazi')
    expect(otherGenderThread.divinationData).not.toHaveProperty('skippedReason')
    expect(missingGenderThread.recommendation.method).not.toBe('bazi')
    expect(missingGenderThread.divinationData).not.toHaveProperty('skippedReason')
  })

  it('unlocks a thread and grants at least three follow-ups', () => {
    saveConsultationThread(makeThread({ followUpsRemaining: 1 }))

    const thread = unlockConsultationThread('thread_existing')

    expect(thread?.isUnlocked).toBe(true)
    expect(thread?.followUpsRemaining).toBe(3)
    expect(getConsultationThread('thread_existing')?.isUnlocked).toBe(true)
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(thread)
  })

  it('re-sanitizes polluted fullReport when unlocking bare chart shell thread', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: { question: '测试问题' },
        fullReport: {
          ...makeThread().fullReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
            explanation: '旧 AI 残留假信号',
          },
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财（3爻）'],
            explanation: '旧 AI 残留',
          },
        },
      }),
    )

    const thread = unlockConsultationThread('thread_existing')

    expect(thread?.isUnlocked).toBe(true)
    expect(thread?.fullReport.divinationBasis.coreSignals).toEqual(['六爻占问'])
    expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('用神'))).toBe(
      false,
    )
    expect(thread?.freeReport.divinationBasis.coreSignals).toEqual(['六爻占问'])
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        fullReport: expect.objectContaining({
          divinationBasis: expect.objectContaining({
            coreSignals: ['六爻占问'],
          }),
        }),
      }),
    )
  })

  it('rewrites blank-shell basis on unlock while keeping AI narrative for valid charts', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          useGod: { relation: '官鬼', yaoPositions: [3] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神爻发动'] },
        },
        fullReport: {
          ...makeThread().fullReport,
          summary: {
            title: '保留的 AI 标题',
            conclusion: '保留的 AI 结论',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
            explanation: '污染假说明',
          },
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['伏吟：', '核心意象：'],
            explanation: '污染假说明',
          },
        },
      }),
    )

    const thread = unlockConsultationThread('thread_existing')

    expect(thread?.isUnlocked).toBe(true)
    expect(thread?.fullReport.summary.conclusion).toBe('保留的 AI 结论')
    expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('用神：官鬼'))).toBe(
      true,
    )
    expect(thread?.fullReport.divinationBasis.coreSignals).not.toContain('伏吟：')
    expect(thread?.fullReport.divinationBasis.explanation).not.toContain('污染假说明')
  })

  it('appends user and assistant messages and decrements follow-up count', () => {
    saveConsultationThread(makeThread({ isUnlocked: true, followUpsRemaining: 2 }))

    const thread = addFollowUp('thread_existing', '我现在应该主动联系吗？')

    expect(thread?.followUpsRemaining).toBe(1)
    expect(thread?.messages).toHaveLength(2)
    expect(thread?.messages[0]).toMatchObject({ role: 'user', content: '我现在应该主动联系吗？' })
    expect(thread?.messages[1]?.role).toBe('assistant')
    expect(thread?.messages[1]?.content).toContain('六爻占问')
    expect(thread?.messages[1]?.content).toContain('我现在应该主动联系吗？')
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(thread)
  })

  it('does not emit blank yingQi primaryWindow in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '应爻', yaoPositions: [6] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '   ', reasons: ['占位'] },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '本周要不要先发消息？')

    expect(thread?.messages[1]?.content).toContain('盘面程序线索')
    expect(thread?.messages[1]?.content).toContain('用神取应爻')
    expect(thread?.messages[1]?.content).not.toContain('应期窗口')
  })

  it('does not emit blank yingQi reasons shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '应爻', yaoPositions: [6] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['   ', ''] },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '本周要不要先发消息？')

    expect(thread?.messages[1]?.content).toContain('用神取应爻')
    expect(thread?.messages[1]?.content).not.toContain('应期窗口')
  })

  it('does not emit blank sixRelations/sixSpirits shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '应爻', yaoPositions: [6] },
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['', '   '],
          sixSpirits: [''],
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '六亲六神怎么看？')

    expect(thread?.messages[1]?.content).toContain('盘面程序线索')
    expect(thread?.messages[1]?.content).not.toMatch(/六亲已程序标定|六神已程序标定|六神初爻\s*（气氛辅助）/)
  })

  it('does not emit blank useGod shells in follow-up program clues', () => {
    for (const useGod of [{}, { relation: '   ', yaoPositions: [6] }, { relation: '应爻', yaoPositions: [] }]) {
      saveConsultationThread(
        makeThread({
          isUnlocked: true,
          followUpsRemaining: 2,
          divinationData: {
            method: 'liuyao',
            useGod,
            worldYao: 3,
            responseYao: 6,
          },
        }),
      )

      const thread = addFollowUp('thread_existing', '用神怎么看？')
      const programClue = thread?.messages[1]?.content.match(/盘面程序线索：[^。]+。/)?.[0] ?? ''

      expect(programClue).not.toMatch(/用神取/)
    }
  })

  it('does not emit blank changedRelations/movingRelations shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '应爻', yaoPositions: [6] },
          changedRelations: [{}],
          movingRelations: [{ relation: '   ' }],
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '动变怎么看？')

    expect(thread?.messages[1]?.content).toContain('盘面程序线索')
    expect(thread?.messages[1]?.content).toContain('用神取应爻')
    expect(thread?.messages[1]?.content).not.toMatch(/变爻关系|动爻日辰/)
  })

  it('grounds follow-up reply in local chart program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '应爻', yaoPositions: [6] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
          movingRelations: [{ yaoPosition: 3, yaoBranch: '子', dayBranch: '午', relation: '日辰克动爻' }],
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
          sixSpirits: ['青龙', '玄武', '白虎', '螣蛇', '勾陈', '朱雀'],
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '本周要不要先发消息？')

    expect(thread?.messages[1]?.content).toContain('盘面程序线索')
    expect(thread?.messages[1]?.content).toContain('用神取应爻')
    expect(thread?.messages[1]?.content).toContain('对应当前问题最相关的一处力量')
    expect(thread?.messages[1]?.content).toContain('应期窗口优先看7天')
    expect(thread?.messages[1]?.content).toContain('动爻日辰：日辰克动爻')
    expect(thread?.messages[1]?.content).toContain('世应六亲世官鬼·应父母')
    expect(thread?.messages[1]?.content).toContain('六神初爻青龙')
    expect(thread?.messages[1]?.content).toContain('知识提示（应期观察窗口）')
    expect(thread?.messages[1]?.content).not.toMatch(/知识提示（liuyao\./)
    expect(thread?.messages[1]?.content).toContain('专业清晰')
  })

  it('disambiguates follow-up useGod gloss by intake category', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        intake: {
          category: 'wealth',
          question: '这笔收益现在适合跟进吗',
          background: '',
          focusAreas: ['行动建议'],
          preferredStyle: 'professional',
        },
        divinationData: {
          method: 'liuyao',
          useGod: { relation: '妻财', yaoPositions: [4] },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '要不要先投一小笔试水？')

    expect(thread?.messages[1]?.content).toContain('用神取妻财')
    expect(thread?.messages[1]?.content).toContain('财运资源与收益边界')
    expect(thread?.messages[1]?.content).toContain('议题回扣（财富规划）')
    expect(thread?.messages[1]?.content).toMatch(/收益|止损|观察窗口/)
    expect(thread?.messages[1]?.content).toMatch(/重仓|短期波动/)
  })

  it('keeps dream program signals on zhougong free report', async () => {
    const thread = await createConsultationThread({
      category: 'dream',
      question: '梦到工作考试迟到很焦虑',
      background: '',
      focusAreas: ['结果判断'],
      preferredStyle: 'professional',
    })

    expect(thread.freeReport.divinationBasis.coreSignals.some((signal) => signal.includes('核心意象') || signal.includes('梦境主题'))).toBe(true)
    expect(thread.fullReport.divinationBasis.explanation).toContain('程序梦象')
  })

  it('softens follow-up tone when preferredStyle is gentle', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        intake: {
          category: 'relationship',
          question: '我该主动联系吗？',
          background: '',
          focusAreas: ['行动建议'],
          preferredStyle: 'gentle',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '会不会显得我太着急？')

    expect(thread?.messages[1]?.content).toContain('温和安抚')
    expect(thread?.messages[1]?.content).toContain('先稳住情绪再给动作')
    expect(thread?.messages[1]?.content).toContain('阅读边界（六爻阅读边界）')
    expect(thread?.messages[1]?.content).toContain('不是吉凶宣判')
  })

  it('tells follow-up to complete birth info when bazi chart was skipped', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '我的日主强弱怎么看？')

    expect(thread?.messages[1]?.content).toContain('八字排盘已跳过')
    expect(thread?.messages[1]?.content).toContain('补全出生信息')
    expect(thread?.messages[1]?.content).not.toMatch(/知识提示（/)
  })

  it('does not emit polluted bazi shells in follow-up when chart was skipped', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
          dayMaster: '甲',
          dayMasterStrength: { label: '偏强', evidence: ['月令得气'] },
          tenGods: {
            byPillar: { year: '比肩', month: '正官', day: '比肩', hour: '偏财' },
            summary: ['正官'],
          },
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '丙', branch: '午' },
            day: { stem: '戊', branch: '子' },
            hour: { stem: '庚', branch: '申' },
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '接下来该怎么安排节奏？')
    const programClue = thread?.messages[1]?.content.match(/盘面程序线索：[^。]+。/)?.[0]

    expect(programClue).toBe(
      '盘面程序线索：八字排盘已跳过（出生信息不完整或格式无效，暂不生成八字盘），请先补全出生信息。',
    )
  })

  it('does not write polluted bazi memory hint from stale fullReport when chart was skipped', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
          dayMaster: '甲',
          dayMasterStrength: { label: '偏强', evidence: ['月令得气'] },
          tenGods: {
            byPillar: { year: '比肩', month: '正官', day: '比肩', hour: '偏财' },
            summary: ['正官'],
          },
        },
        fullReport: {
          ...makeThread().fullReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命盘',
            coreSignals: ['日主：甲（偏强）', '十神：月正官', '通根：有根'],
            explanation: '旧报告残留假信号',
          },
        },
      }),
    )

    addFollowUp('thread_existing', '接下来该怎么安排节奏？')

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toBe('出生信息：待补全')
    expect(memory[0]?.programHint).not.toMatch(/日主|十神|通根/)
  })

  it('does not sync created record when initial bazi chart is permanently skipped', async () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    vi.spyOn(methodRecommendation, 'recommendMethod').mockReturnValue({
      method: 'bazi',
      label: '八字命盘',
      reason: '测试八字',
      alternatives: [],
    })

    const thread = await createConsultationThread({
      category: 'fortune',
      question: '未来几年整体运势如何？',
      background: '',
      focusAreas: ['长期趋势'],
      preferredStyle: 'professional',
    })

    expect(thread.recommendation.method).toBe('bazi')
    expect(thread.divinationData).toHaveProperty('skippedReason')
    expect(thread.fullReport.summary.conclusion).toContain('八字盘尚未生成')
    expect(syncCreatedConsultationRecord).not.toHaveBeenCalled()
    expect(syncUnlockedConsultationRecord).not.toHaveBeenCalled()
  })

  it('grounds bazi follow-up in day-master, month ten-god and roots clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
          tenGods: {
            byPillar: { year: '偏印', month: '劫财', day: '比肩', hour: '食神' },
            summary: ['劫财'],
          },
          dayMasterRoots: { dayMaster: '甲', hasRoot: true, rootedPillars: ['month'] },
          twelveStages: {
            dayMaster: '甲',
            byPillar: { year: '沐浴', month: '长生', day: '帝旺', hour: '衰' },
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲（偏弱）')
    expect(thread?.messages[1]?.content).toContain('月柱十神劫财')
    expect(thread?.messages[1]?.content).toContain('日主有通根')
    expect(thread?.messages[1]?.content).toContain('月令长生长生')
  })

  it('does not emit blank tenGods shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
          tenGods: {
            byPillar: { year: '', month: '   ', day: '', hour: '' },
            summary: [],
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲（偏弱）')
    expect(thread?.messages[1]?.content).not.toMatch(/月柱十神/)
  })

  it('does not emit blank twelveStages shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
          twelveStages: {
            dayMaster: '甲',
            byPillar: { year: '', month: '   ', day: '', hour: '' },
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲（偏弱）')
    expect(thread?.messages[1]?.content).not.toMatch(/月令长生/)
  })

  it('does not emit blank dayMaster shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '   ',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('强弱判为偏弱')
    expect(thread?.messages[1]?.content).not.toMatch(/日主\s*[（(]|日主：/)
  })

  it('does not emit blank dayMasterStrength shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '   ', evidence: [''] },
          dayMasterRoots: {
            dayMaster: '甲',
            rootedPillars: ['month'],
            hasRoot: true,
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲')
    expect(thread?.messages[1]?.content).toContain('日主有通根')
    expect(thread?.messages[1]?.content).not.toMatch(/偏弱|偏强|趋于平衡/)
  })

  it('does not emit blank dayMasterRoots shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
          dayMasterRoots: { hasRoot: false },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲（偏弱）')
    expect(thread?.messages[1]?.content).not.toMatch(/通根|有根|未见通根/)
  })

  it('does not emit blank naYin shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dayMaster: '甲',
          dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
          naYin: { byPillar: { day: '   ' } },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近该先稳住还是扩张？')

    expect(thread?.messages[1]?.content).toContain('日主甲（偏弱）')
    expect(thread?.messages[1]?.content).not.toMatch(/纳音/)
  })

  it('does not emit blank qimen usefulGod shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyDoor: '开门',
          dutyChief: '天辅',
          usefulGod: { relationHint: '开门', palacePosition: 0, direction: '坎' },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '值使门该怎么看？')

    expect(thread?.messages[1]?.content).toMatch(/值使门/)
    expect(thread?.messages[1]?.content).not.toMatch(/程序用神宫|用神宫启发式/)
  })

  it('does not emit blank qimen duty door/chief or invalid palace shells in follow-up clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyDoor: '   ',
          dutyChief: '',
          zhiFuPalace: 10,
          zhiShiPalace: 0,
          escapeType: 'yang',
          bureauNumber: 3,
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '现在适合小试吗？')

    expect(thread?.messages[1]?.content).not.toMatch(/值使门|值符星|值使落|值符落/)
    expect(thread?.messages[1]?.content).toMatch(/阳遁3局/)
  })

  it('does not emit invalid qimen bureau shells in follow-up clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          escapeType: 'yang',
          bureauNumber: 0,
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '现在适合小试吗？')

    expect(thread?.messages[1]?.content).not.toMatch(/阳遁|阴遁/)
    expect(thread?.messages[1]?.content).not.toMatch(/程序局数/)
  })

  it('includes qimen duty door/chief in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyDoor: '开门',
          dutyChief: '天辅',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          escapeType: 'yang',
          bureauNumber: 3,
          usefulGod: {
            relationHint: '开门',
            palacePosition: 1,
            direction: '坎',
          },
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '现在适合小试吗？')

    expect(thread?.messages[1]?.content).toContain('值使门开门（1宫）')
    expect(thread?.messages[1]?.content).toContain('值符星天辅（6宫）')
    expect(thread?.messages[1]?.content).toContain('阳遁3局')
  })

  it('grounds zhougong follow-up in dream program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '梦境解析',
          alternatives: [],
        },
        divinationData: {
          keywords: ['考试', '迟到'],
          categories: [{ name: '事业学业' }],
          fortune: 'bad',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '这个梦是在提醒什么？')

    expect(thread?.messages[1]?.content).toContain('核心意象考试、迟到')
    expect(thread?.messages[1]?.content).toContain('梦境主题事业学业')
    expect(thread?.messages[1]?.content).toContain('情绪底色情绪偏紧绷')
    expect(thread?.messages[1]?.content).toContain('象征提醒，非预言')
    expect(thread?.messages[1]?.content).toContain('禁止恐吓式断语')
  })

  it('grounds palmistry follow-up in main-line program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '手相咨询',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '主线尚稳',
          lifeLine: '承压节奏需观察',
          headLine: '判断易被打断',
          heartLine: '情绪边界需收',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近状态怎么调？')

    expect(thread?.messages[1]?.content).toContain('掌纹整体主线尚稳')
    expect(thread?.messages[1]?.content).toContain('生命线承压节奏需观察')
    expect(thread?.messages[1]?.content).toContain('智慧线判断易被打断')
    expect(thread?.messages[1]?.content).toContain('感情线情绪边界需收')
    expect(thread?.messages[1]?.content).toContain('非医疗诊断')
  })

  it('does not emit blank palmistry line shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        intake: {
          category: 'fortune',
          question: '最近状态怎么调',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '手相咨询',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '   ',
          lifeLine: '',
          headLine: '   ',
          heartLine: '',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '最近状态怎么调？')
    const programClue = thread?.messages[1]?.content.match(/盘面程序线索：[^。]+。/)?.[0] ?? ''

    expect(programClue).toBe('')
    expect(thread?.messages[1]?.content).not.toMatch(/盘面程序线索：/)
    expect(thread?.messages[1]?.content).not.toMatch(/掌纹整体|生命线|智慧线|感情线/)
    expect(thread?.messages[1]?.content).not.toMatch(/知识提示（/)
  })

  it('does not emit blank zhougong dream shells in follow-up program clues', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        intake: {
          category: 'dream',
          question: '梦到空白场景',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '梦境解析',
          alternatives: [],
        },
        divinationData: {
          keywords: ['', '   '],
          categories: [{ name: '   ' }],
          fortune: 'invalid',
        },
      }),
    )

    const thread = addFollowUp('thread_existing', '这个梦是在提醒什么？')
    const programClue = thread?.messages[1]?.content.match(/盘面程序线索：[^。]+。/)?.[0] ?? ''

    expect(programClue).not.toMatch(/核心意象|梦境主题|情绪底色/)
    expect(thread?.messages[1]?.content).not.toMatch(/知识提示（/)
  })

  it('keeps unlock state when user unlocks during method switch AI wait', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false, followUpsRemaining: 1 }))

    let resolveAi!: (value: string) => void
    vi.mocked(getTextAnalysis).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAi = resolve
        }),
    )

    const switchPromise = switchConsultationMethod('thread_existing', 'qimen')

    const unlocked = unlockConsultationThread('thread_existing')
    expect(unlocked?.isUnlocked).toBe(true)

    resolveAi(
      JSON.stringify({
        summary: {
          title: '切换后报告',
          conclusion: '先稳住节奏。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['奇门决策'],
          explanation: '框架',
        },
        situation: {
          currentState: '观察',
          hiddenFactors: [],
          opportunity: '验证',
          obstacle: '催促',
        },
        riskWarnings: [],
        actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
        timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
        followUpSuggestions: ['下一步？'],
      }),
    )

    const thread = await switchPromise

    expect(thread?.recommendation.method).toBe('qimen')
    expect(thread?.isUnlocked).toBe(true)
    expect(thread?.followUpsRemaining).toBeGreaterThanOrEqual(3)
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(thread)
    expect(syncCreatedConsultationRecord).not.toHaveBeenCalled()
  })

  it('keeps unlock state when unlock lands after switch pre-save read', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false, followUpsRemaining: 1, updatedAt: 100 }))

    let resolveAi!: (value: string) => void
    vi.mocked(getTextAnalysis).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAi = resolve
        }),
    )

    const qimenReport = {
      summary: {
        title: '切换后报告',
        conclusion: '先稳住节奏。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['奇门决策'],
        explanation: '框架',
      },
      situation: {
        currentState: '观察',
        hiddenFactors: [],
        opportunity: '验证',
        obstacle: '催促',
      },
      riskWarnings: [],
      actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
      timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
      followUpSuggestions: ['下一步？'],
    }

    let postAiReads = 0
    const origGet = getConsultationThread
    const getSpy = vi.spyOn(await import('./storage'), 'getConsultationThread').mockImplementation((id) => {
      const current = origGet(id)
      if (!current) return null
      postAiReads += 1
      if (postAiReads === 1) return current
      const unlocked: ConsultationThread = {
        ...current,
        isUnlocked: true,
        followUpsRemaining: 3,
        updatedAt: current.updatedAt + 1000,
      }
      saveConsultationThread(unlocked)
      return origGet(id)
    })

    const switchPromise = switchConsultationMethod('thread_existing', 'qimen')
    resolveAi(JSON.stringify(qimenReport))

    const thread = await switchPromise
    getSpy.mockRestore()

    expect(thread?.isUnlocked).toBe(true)
    expect(getConsultationThread('thread_existing')?.isUnlocked).toBe(true)
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({ isUnlocked: true, recommendation: expect.objectContaining({ method: 'qimen' }) }),
    )
  })

  it('keeps switched method when unlock began with stale read before switch finished', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false, followUpsRemaining: 1, updatedAt: 100 }))
    const staleLiuyao = getConsultationThread('thread_existing')!

    await switchConsultationMethod('thread_existing', 'qimen')
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('qimen')

    const origGet = getConsultationThread
    let reads = 0
    vi.spyOn(storage, 'getConsultationThread').mockImplementation((id) => {
      reads += 1
      if (reads === 1) return staleLiuyao
      return origGet(id)
    })

    const unlocked = unlockConsultationThread('thread_existing')

    expect(unlocked?.recommendation.method).toBe('qimen')
    expect(unlocked?.isUnlocked).toBe(true)
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('qimen')
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({ isUnlocked: true, recommendation: expect.objectContaining({ method: 'qimen' }) }),
    )
  })

  it('keeps follow-up messages when unlock re-reads after follow-up landed', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        updatedAt: 500,
        messages: [
          { id: 'm1', role: 'user', content: '换法后还能问吗？', createdAt: 200 },
          { id: 'm2', role: 'assistant', content: '可以，先回到核心信号。', createdAt: 201 },
        ],
      }),
    )
    const staleLocked = makeThread({ isUnlocked: false, followUpsRemaining: 1, messages: [], updatedAt: 100 })

    const origGet = getConsultationThread
    let reads = 0
    vi.spyOn(storage, 'getConsultationThread').mockImplementation((id) => {
      reads += 1
      if (reads === 1) return staleLocked
      return origGet(id)
    })

    const unlocked = unlockConsultationThread('thread_existing')

    expect(unlocked?.messages).toHaveLength(2)
    expect(unlocked?.messages[0]?.content).toBe('换法后还能问吗？')
    expect(getConsultationThread('thread_existing')?.messages).toHaveLength(2)
  })

  it('rejects follow-up when cross-method switch finished before follow-up save', () => {
    const liuyaoThread = makeThread({ isUnlocked: true, followUpsRemaining: 3 })
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 3,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '已切换',
          alternatives: [],
        },
        fullReport: {
          ...liuyaoThread.fullReport,
          divinationBasis: {
            ...liuyaoThread.fullReport.divinationBasis,
            method: 'qimen',
            methodLabel: '奇门决策',
          },
        },
        freeReport: {
          ...liuyaoThread.freeReport,
          divinationBasis: {
            ...liuyaoThread.freeReport.divinationBasis,
            method: 'qimen',
            methodLabel: '奇门决策',
          },
        },
      }),
    )

    const origGet = getConsultationThread
    let reads = 0
    vi.spyOn(storage, 'getConsultationThread').mockImplementation((id) => {
      reads += 1
      if (reads === 1) return liuyaoThread
      return origGet(id)
    })

    const followUp = addFollowUp('thread_existing', '换法后还能问吗？')

    expect(followUp).toBeNull()
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('qimen')
    expect(getConsultationThread('thread_existing')?.messages).toEqual([])
    expect(getConsultationThread('thread_existing')?.followUpsRemaining).toBe(3)
  })

  it('aborts cross-method switch when follow-up lands during AI wait', async () => {
    saveConsultationThread(makeThread({ isUnlocked: true, followUpsRemaining: 3, messages: [] }))

    let resolveAi!: (value: string) => void
    vi.mocked(getTextAnalysis).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAi = resolve
        }),
    )

    const switchPromise = switchConsultationMethod('thread_existing', 'qimen')

    const followUp = addFollowUp('thread_existing', '换法期间还能问吗？')
    expect(followUp?.messages).toHaveLength(2)

    resolveAi(
      JSON.stringify({
        summary: {
          title: '切换后报告',
          conclusion: '先稳住节奏。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['奇门决策'],
          explanation: '框架',
        },
        situation: {
          currentState: '观察',
          hiddenFactors: [],
          opportunity: '验证',
          obstacle: '催促',
        },
        riskWarnings: [],
        actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
        timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
        followUpSuggestions: ['下一步？'],
      }),
    )

    const afterSwitch = await switchPromise

    expect(afterSwitch?.recommendation.method).toBe('liuyao')
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('liuyao')
    expect(getConsultationThread('thread_existing')?.messages).toHaveLength(2)
    expect(getConsultationThread('thread_existing')?.followUpsRemaining).toBe(2)
  })

  it('does not write polluted bazi memory hint when creating permanently skipped chart', async () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    localStorage.removeItem(MEMORY_TIMELINE_STORAGE_KEY)
    vi.spyOn(methodRecommendation, 'recommendMethod').mockReturnValue({
      method: 'bazi',
      label: '八字命盘',
      reason: '测试八字',
      alternatives: [],
    })

    await createConsultationThread({
      category: 'fortune',
      question: '未来几年整体运势如何？',
      background: '',
      focusAreas: ['长期趋势'],
      preferredStyle: 'professional',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toBe('出生信息：待补全')
    expect(memory[0]?.programHint).not.toMatch(/日主|十神|通根/)
  })

  it('does not write polluted bazi memory hint when switching to permanently skipped chart', async () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    localStorage.removeItem(MEMORY_TIMELINE_STORAGE_KEY)
    saveConsultationThread(makeThread({ isUnlocked: false }))

    await switchConsultationMethod('thread_existing', 'bazi')

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toBe('出生信息：待补全')
    expect(memory[0]?.programHint).not.toMatch(/日主|十神|通根/)
  })

  it('does not write AI hallucinated memory hint for bare liuyao chart shells', () => {
    localStorage.removeItem(MEMORY_TIMELINE_STORAGE_KEY)
    saveConsultationThread(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: { question: '测试问题' },
        fullReport: {
          ...makeThread().fullReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
            explanation: '旧报告残留假信号',
          },
        },
      }),
    )

    addFollowUp('thread_existing', '接下来该怎么安排节奏？')

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toBeUndefined()
  })

  it('does not write memory programHint when switching to palmistry without main-line signals', async () => {
    localStorage.removeItem(MEMORY_TIMELINE_STORAGE_KEY)
    saveConsultationThread(makeThread({ isUnlocked: false }))

    await switchConsultationMethod('thread_existing', 'palmistry')

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
      method?: string
    }>
    const palmEvent = memory.find((item) => item.method === 'palmistry')
    expect(palmEvent?.programHint).toBeUndefined()
  })

  it('does not merge AI hallucinated basis when switching to bare qimen chart shell', async () => {
    const qimenLogic = await import('../games/qimen/logic')
    const qimenSpy = vi.spyOn(qimenLogic, 'generateQiMenChart').mockReturnValueOnce({
      question: '当前局势该怎么看？',
    } as unknown as ReturnType<typeof qimenLogic.generateQiMenChart>)
    const aiSpy = vi.mocked(getTextAnalysis)

    try {
      saveConsultationThread(makeThread({ isUnlocked: false }))
      aiSpy.mockClear()
      const thread = await switchConsultationMethod('thread_existing', 'qimen')

      expect(aiSpy).not.toHaveBeenCalled()
      expect(thread?.fullReport.divinationBasis.coreSignals).toEqual(['奇门决策'])
      expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('局数'))).toBe(
        false,
      )
      expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('值使门'))).toBe(
        false,
      )
    } finally {
      qimenSpy.mockRestore()
    }
  })

  it('does not clobber cross-method switch when stale bazi reconcile finishes late', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        intake: {
          ...relationshipIntake,
          category: 'fortune',
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    let resolveReconcileAi!: (value: string) => void
    vi.mocked(getTextAnalysis).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveReconcileAi = resolve
        }),
    )

    const reconcilePromise = reconcileStaleBaziConsultationThread('thread_existing')
    const qimen = await switchConsultationMethod('thread_existing', 'qimen')
    expect(qimen?.recommendation.method).toBe('qimen')

    resolveReconcileAi(
      JSON.stringify({
        summary: {
          title: '晚到的八字报告',
          conclusion: '应被丢弃。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主'],
          explanation: '框架',
        },
        situation: {
          currentState: '观察',
          hiddenFactors: [],
          opportunity: '验证',
          obstacle: '催促',
        },
        riskWarnings: [],
        actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
        timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
        followUpSuggestions: ['下一步？'],
      }),
    )

    const afterReconcile = await reconcilePromise

    expect(afterReconcile?.recommendation.method).toBe('qimen')
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('qimen')
    expect(getConsultationThread('thread_existing')?.fullReport.summary.title).not.toBe('晚到的八字报告')
  })

  it('does not clobber newer method when an earlier cross-method switch finishes late', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false }))

    let resolveQimenAi!: (value: string) => void
    vi.mocked(getTextAnalysis).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveQimenAi = resolve
        }),
    )

    const qimenPromise = switchConsultationMethod('thread_existing', 'qimen')
    const palmistry = await switchConsultationMethod('thread_existing', 'palmistry')
    expect(palmistry?.recommendation.method).toBe('palmistry')

    resolveQimenAi(
      JSON.stringify({
        summary: {
          title: '晚到的奇门报告',
          conclusion: '应被丢弃。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['奇门决策'],
          explanation: '框架',
        },
        situation: {
          currentState: '观察',
          hiddenFactors: [],
          opportunity: '验证',
          obstacle: '催促',
        },
        riskWarnings: [],
        actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
        timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
        followUpSuggestions: ['下一步？'],
      }),
    )

    const afterLateQimen = await qimenPromise

    expect(afterLateQimen?.recommendation.method).toBe('palmistry')
    expect(getConsultationThread('thread_existing')?.recommendation.method).toBe('palmistry')
    expect(getConsultationThread('thread_existing')?.fullReport.summary.title).not.toBe('晚到的奇门报告')
  })

  it('does not clobber when a second stale bazi reconcile finishes after the first', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        intake: {
          ...relationshipIntake,
          category: 'fortune',
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    let resolveFirst!: (value: string) => void
    let resolveSecond!: (value: string) => void
    vi.mocked(getTextAnalysis)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve
          }),
      )

    const firstReport = {
      summary: {
        title: '第一份对账',
        conclusion: '先稳住。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主'],
        explanation: '框架',
      },
      situation: {
        currentState: '观察',
        hiddenFactors: [],
        opportunity: '验证',
        obstacle: '催促',
      },
      riskWarnings: [],
      actionPlan: { immediate: ['观察'], shortTerm: ['复盘'], avoid: ['催促'] },
      timeline: { sevenDays: '观察', thirtyDays: '趋势', ninetyDays: '调整' },
      followUpSuggestions: ['下一步？'],
    }
    const secondReport = {
      ...firstReport,
      summary: {
        title: '第二份对账',
        conclusion: '应被丢弃。',
        confidence: '中等',
      },
    }

    const p1 = reconcileStaleBaziConsultationThread('thread_existing')
    const p2 = reconcileStaleBaziConsultationThread('thread_existing')

    resolveFirst(JSON.stringify(firstReport))
    await p1
    const afterFirst = getConsultationThread('thread_existing')
    expect(afterFirst?.divinationData).not.toHaveProperty('skippedReason')
    const updatedAtAfterFirst = afterFirst!.updatedAt

    resolveSecond(JSON.stringify(secondReport))
    await p2
    expect(getConsultationThread('thread_existing')?.updatedAt).toBe(updatedAtAfterFirst)
    expect(getConsultationThread('thread_existing')?.fullReport.summary.title).not.toBe('第二份对账')
  })

  it('switches method, regenerates local chart fields, and updates habit preference', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false }))

    const thread = await switchConsultationMethod('thread_existing', 'qimen')

    expect(thread?.recommendation.method).toBe('qimen')
    expect(thread?.recommendation.label).toBe('奇门决策')
    expect(thread?.recommendation.alternatives[0]?.method).toBe('liuyao')
    expect(thread?.divinationData).toEqual(expect.objectContaining({ dutyDoor: expect.any(String) }))
    expect(thread?.freeReport.divinationBasis.method).toBe('qimen')
  })

  it('clears follow-up messages when switching method so records stay consistent', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 1,
        messages: [
          { id: 'm1', role: 'user', content: '旧追问', createdAt: 1 },
          { id: 'm2', role: 'assistant', content: '从六爻占问的专业视角看…', createdAt: 2 },
        ],
      }),
    )

    const thread = await switchConsultationMethod('thread_existing', 'qimen')

    expect(thread?.recommendation.method).toBe('qimen')
    expect(thread?.messages).toEqual([])
    expect(thread?.followUpsRemaining).toBe(3)
  })

  it('syncs unlocked cloud record after method switch when thread already unlocked', async () => {
    saveConsultationThread(makeThread({ isUnlocked: true, followUpsRemaining: 3 }))
    vi.mocked(syncUnlockedConsultationRecord).mockClear()
    vi.mocked(syncCreatedConsultationRecord).mockClear()

    const thread = await switchConsultationMethod('thread_existing', 'qimen')

    expect(thread?.isUnlocked).toBe(true)
    expect(syncUnlockedConsultationRecord).toHaveBeenCalledWith(thread)
    expect(syncCreatedConsultationRecord).not.toHaveBeenCalled()
  })

  it('syncs created cloud record after method switch when thread still locked', async () => {
    saveConsultationThread(makeThread({ isUnlocked: false }))
    vi.mocked(syncUnlockedConsultationRecord).mockClear()
    vi.mocked(syncCreatedConsultationRecord).mockClear()

    const thread = await switchConsultationMethod('thread_existing', 'qimen')

    expect(thread?.isUnlocked).toBe(false)
    expect(syncCreatedConsultationRecord).toHaveBeenCalledWith(thread)
    expect(syncUnlockedConsultationRecord).not.toHaveBeenCalled()
  })

  it('merges anonymous birth profile when switching to bazi without intake birthInfo', async () => {
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )
    saveConsultationThread(makeThread({ isUnlocked: false }))

    const thread = await switchConsultationMethod('thread_existing', 'bazi')

    expect(thread?.intake.birthInfo?.birthDate).toBe('1990-05-01')
    expect(thread?.intake.birthInfo?.gender).toBe('female')
    expect(thread?.divinationData).not.toHaveProperty('skippedReason')
    expect(thread?.recommendation.method).toBe('bazi')
  })

  it('keeps bazi skip fallback when switching without chart-ready birth info', async () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    saveConsultationThread(makeThread({ isUnlocked: false }))
    vi.mocked(syncCreatedConsultationRecord).mockClear()
    vi.mocked(syncUnlockedConsultationRecord).mockClear()

    const thread = await switchConsultationMethod('thread_existing', 'bazi')

    expect(thread?.divinationData).toHaveProperty('skippedReason')
    expect(thread?.fullReport.summary.conclusion).toContain('八字盘尚未生成')
    expect(thread?.fullReport.divinationBasis.coreSignals).toContain('出生信息：待补全')
    expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('日主'))).toBe(false)
    expect(syncCreatedConsultationRecord).not.toHaveBeenCalled()
    expect(syncUnlockedConsultationRecord).not.toHaveBeenCalled()
  })

  it('reconciles stale bazi skip when switching to same method after profile is completed', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        intake: {
          ...relationshipIntake,
          category: 'fortune',
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    const thread = await switchConsultationMethod('thread_existing', 'bazi')

    expect(thread?.intake.birthInfo?.birthDate).toBe('1990-05-01')
    expect(thread?.divinationData).not.toHaveProperty('skippedReason')
    expect(thread?.recommendation.method).toBe('bazi')
    expect(thread?.recommendation.reason).toBe('综合运势适合八字。')
  })

  it('preserves follow-up messages when reconciling stale bazi skip after profile completion', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        messages: [{ id: 'm1', role: 'user', content: '补档前问过', createdAt: 100 }],
        intake: {
          ...relationshipIntake,
          category: 'fortune',
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'female',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    const after = await reconcileStaleBaziConsultationThread('thread_existing')

    expect(after?.divinationData).not.toHaveProperty('skippedReason')
    expect(after?.messages).toHaveLength(1)
    expect(after?.messages[0]?.content).toBe('补档前问过')
    expect(after?.followUpsRemaining).toBe(2)
  })

  it('does not reconcile stale bazi when merged profile still cannot chart', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        intake: {
          ...relationshipIntake,
          category: 'fortune',
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
        updatedAt: 4242,
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'other',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    const after = await reconcileStaleBaziConsultationThread('thread_existing')

    expect(after?.divinationData).toHaveProperty('skippedReason')
    expect(after?.updatedAt).toBe(4242)
  })

  it('reconciles stale bazi when intake has invalid birthDate but profile is valid', async () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        intake: {
          ...relationshipIntake,
          category: 'fortune',
          birthInfo: {
            gender: 'male',
            birthDate: '1998-99-99',
            birthTime: '12:00',
          },
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势适合八字。',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({
        gender: 'male',
        birthDate: '1990-05-01',
        birthTime: '12:00',
      }),
    )

    const after = await reconcileStaleBaziConsultationThread('thread_existing')

    expect(after?.intake.birthInfo?.birthDate).toBe('1990-05-01')
    expect(after?.divinationData).not.toHaveProperty('skippedReason')
  })

  it('returns null when follow-ups are exhausted', () => {
    saveConsultationThread(makeThread({ isUnlocked: true, followUpsRemaining: 0 }))

    expect(addFollowUp('thread_existing', '还能继续问吗？')).toBeNull()
  })

  it('returns null for punctuation-only follow-up questions', () => {
    saveConsultationThread(makeThread({ isUnlocked: true, followUpsRemaining: 2 }))

    expect(addFollowUp('thread_existing', '————')).toBeNull()
    expect(addFollowUp('thread_existing', '····')).toBeNull()
    expect(getConsultationThread('thread_existing')?.followUpsRemaining).toBe(2)
  })

  it('rejects punctuation-only questions when creating consultation threads', async () => {
    await expect(
      createConsultationThread({
        ...relationshipIntake,
        question: '————',
        background: '····',
        focusAreas: ['———', '行动建议'],
      }),
    ).rejects.toThrow(/具体咨询问题/)
  })

  it('strips punctuation-only background and focus areas on create', async () => {
    const thread = await createConsultationThread({
      ...relationshipIntake,
      question: '对方最近态度有点冷，还要不要继续联系？',
      background: '————',
      focusAreas: ['———', '行动建议', '对方态度'],
    })

    expect(thread.intake.background).toBe('')
    expect(thread.intake.focusAreas).toEqual(['行动建议', '对方态度'])
  })

  it('returns null when the thread is locked even if follow-ups remain', () => {
    saveConsultationThread(makeThread({ isUnlocked: false, followUpsRemaining: 1 }))

    expect(addFollowUp('thread_existing', '锁定状态还能继续问吗？')).toBeNull()
  })

  it('returns null when bazi skip is stale but anonymous profile can chart', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({ gender: 'female', birthDate: '1990-05-01', birthTime: '12:00' }),
    )

    expect(addFollowUp('thread_existing', '补档后第一问')).toBeNull()
    expect(getConsultationThread('thread_existing')?.followUpsRemaining).toBe(2)
    expect(getConsultationThread('thread_existing')?.messages).toHaveLength(0)
  })

  it('returns null when unlocking while bazi skip is stale but profile can chart', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        followUpsRemaining: 1,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    localStorage.setItem(
      'yiming-anon-birth-profile',
      JSON.stringify({ gender: 'female', birthDate: '1990-05-01', birthTime: '12:00' }),
    )

    expect(unlockConsultationThread('thread_existing')).toBeNull()
    expect(getConsultationThread('thread_existing')?.isUnlocked).toBe(false)
  })

  it('does not sync when unlocking permanently skipped bazi without chart-ready profile', () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    vi.mocked(syncUnlockedConsultationRecord).mockClear()

    const thread = unlockConsultationThread('thread_existing')

    expect(thread?.isUnlocked).toBe(true)
    expect(syncUnlockedConsultationRecord).not.toHaveBeenCalled()
  })

  it('does not sync follow-up when unlocked bazi is still permanently skipped', () => {
    localStorage.removeItem('yiming-anon-birth-profile')
    saveConsultationThread(
      makeThread({
        isUnlocked: true,
        followUpsRemaining: 2,
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          method: 'bazi',
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )
    vi.mocked(syncUnlockedConsultationRecord).mockClear()

    const thread = addFollowUp('thread_existing', '盘还没出来能问吗？')

    expect(thread?.messages).toHaveLength(2)
    expect(syncUnlockedConsultationRecord).not.toHaveBeenCalled()
  })

  it('parses a valid report JSON response wrapped in a markdown fence', () => {
    const report = makeThread().fullReport

    expect(parseReportJson(`\`\`\`json\n${JSON.stringify(report)}\n\`\`\``, 'liuyao')).toEqual(report)
  })

  it('strips knowledge basis snippets from AI report prose while keeping coreSignals', () => {
    const report = makeThread().fullReport
    const dirty = {
      ...report,
      summary: {
        ...report.summary,
        conclusion: `${report.summary.conclusion}知识依据：liuyao.yingqi-window`,
      },
      divinationBasis: {
        ...report.divinationBasis,
        coreSignals: [...report.divinationBasis.coreSignals, '知识依据：liuyao.yingqi-window'],
        explanation: `${report.divinationBasis.explanation}知识依据：liuyao.yingqi-window`,
      },
    }

    const parsed = parseReportJson(JSON.stringify(dirty), 'liuyao')
    expect(parsed).not.toBeNull()
    expect(parsed?.summary.conclusion).not.toMatch(/知识依据/)
    expect(parsed?.divinationBasis.explanation).not.toMatch(/知识依据/)
    expect(parsed?.divinationBasis.coreSignals).toContain('知识框架：应期观察窗口')
    expect(parsed?.divinationBasis.coreSignals.join(' ')).not.toContain('liuyao.yingqi-window')
  })

  it('rejects malformed report JSON instead of trusting arbitrary objects', () => {
    expect(parseReportJson('{"summary":{"title":"只有标题"}}')).toBeNull()
    expect(parseReportJson('不是 JSON')).toBeNull()
  })

  it('rejects punctuation-only report text shells', () => {
    const report = makeThread().fullReport
    expect(
      parseReportJson(
        JSON.stringify({
          ...report,
          summary: { ...report.summary, title: '—' },
        }),
        'liuyao',
      ),
    ).toBeNull()
    expect(
      parseReportJson(
        JSON.stringify({
          ...report,
          summary: { ...report.summary, conclusion: '·' },
        }),
        'liuyao',
      ),
    ).toBeNull()
    expect(
      parseReportJson(
        JSON.stringify({
          ...report,
          divinationBasis: { ...report.divinationBasis, coreSignals: ['—'] },
        }),
        'liuyao',
      ),
    ).toBeNull()
  })

  it('drops labeled blank-shell coreSignals on parse and keeps method label fallback', () => {
    const report = makeThread().fullReport
    const parsed = parseReportJson(
      JSON.stringify({
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          coreSignals: ['用神：—', '伏吟：', '六爻占问'],
        },
      }),
      'liuyao',
    )
    expect(parsed).not.toBeNull()
    expect(parsed?.divinationBasis.coreSignals).toEqual(['六爻占问'])
    expect(parsed?.divinationBasis.coreSignals).not.toContain('用神：—')
    expect(parsed?.divinationBasis.coreSignals).not.toContain('伏吟：')
  })

  it('strips mid-prose blank embeds from parsed report conclusions', () => {
    const report = makeThread().fullReport
    const parsed = parseReportJson(
      JSON.stringify({
        ...report,
        summary: {
          ...report.summary,
          conclusion: '当前仍有牵连。程序线索：用神：—。建议先观察。',
        },
        divinationBasis: {
          ...report.divinationBasis,
          explanation: '程序说明。知识框架：— 再看应期。',
        },
        timeline: {
          ...report.timeline,
          sevenDays: '近七天宜观察。程序线索：用神：—。再小步验证。',
        },
        actionPlan: {
          ...report.actionPlan,
          immediate: ['先稳住。议题行动：—。再试探。'],
        },
      }),
      'liuyao',
    )
    expect(parsed?.summary.conclusion).toContain('当前仍有牵连')
    expect(parsed?.summary.conclusion).toContain('建议先观察')
    expect(parsed?.summary.conclusion).not.toMatch(/程序线索|用神：—/)
    expect(parsed?.divinationBasis.explanation).toContain('程序说明')
    expect(parsed?.divinationBasis.explanation).toContain('再看应期')
    expect(parsed?.divinationBasis.explanation).not.toMatch(/知识框架/)
    expect(parsed?.timeline.sevenDays).toContain('近七天宜观察')
    expect(parsed?.timeline.sevenDays).toContain('再小步验证')
    expect(parsed?.timeline.sevenDays).not.toMatch(/程序线索|用神：—/)
    expect(parsed?.actionPlan.immediate[0]).toContain('先稳住')
    expect(parsed?.actionPlan.immediate[0]).toContain('再试探')
    expect(parsed?.actionPlan.immediate[0]).not.toMatch(/议题行动：—/)
  })

  it('rewrites dirty fullReport blank shells on unlock even when freeReport is already clean', () => {
    saveConsultationThread(
      makeThread({
        isUnlocked: false,
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          useGod: { relation: '官鬼', yaoPositions: [3] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神爻发动'] },
        },
        fullReport: {
          ...makeThread().fullReport,
          summary: {
            title: '保留的 AI 标题',
            conclusion: '保留的 AI 结论',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['用神：—', '伏吟：', '六爻占问'],
            explanation: '污染假说明',
          },
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问'],
            explanation: '免费版保留程序盘面摘要，完整术数依据解锁后查看。',
          },
        },
      }),
    )

    const thread = unlockConsultationThread('thread_existing')

    expect(thread?.isUnlocked).toBe(true)
    expect(thread?.fullReport.summary.conclusion).toBe('保留的 AI 结论')
    expect(thread?.fullReport.divinationBasis.coreSignals.some((signal) => signal.includes('用神：官鬼'))).toBe(
      true,
    )
    expect(thread?.fullReport.divinationBasis.coreSignals).not.toContain('用神：—')
    expect(thread?.fullReport.divinationBasis.coreSignals).not.toContain('伏吟：')
    expect(thread?.fullReport.divinationBasis.explanation).not.toContain('污染假说明')
  })

  it('replaces punctuation-only free-report prose with safe fallbacks', () => {
    const free = buildFreeReportForTest({
      ...makeThread().fullReport,
      summary: {
        title: '—',
        conclusion: '·',
        confidence: '中等',
      },
      situation: {
        currentState: '—',
        hiddenFactors: ['—', '对方态度未明'],
        opportunity: '·',
        obstacle: '—',
      },
      riskWarnings: ['—', '避免催促'],
      actionPlan: {
        immediate: ['—', '先确认反馈'],
        shortTerm: ['·'],
        avoid: ['—'],
      },
      timeline: {
        sevenDays: '—',
        thirtyDays: '三十天内看趋势。',
        ninetyDays: '九十天内判断是否调整期待。',
      },
      followUpSuggestions: ['—', '对方目前的顾虑是什么？'],
    })

    expect(free.summary.title).toBe('六爻占问')
    expect(free.summary.conclusion).toBe('当前摘要以程序盘面线索为主，完整结论解锁后查看。')
    expect(free.situation.currentState).toBe('')
    expect(free.situation.hiddenFactors).toEqual(['对方态度未明'])
    expect(free.situation.obstacle).toBe('完整风险拆解解锁后查看。')
    expect(free.riskWarnings).toEqual(['避免催促'])
    expect(free.actionPlan.immediate).toEqual(['先确认反馈'])
    expect(free.actionPlan.shortTerm).toEqual([])
    expect(free.timeline.sevenDays).toBe('七天窗口以程序盘面线索为准，完整节奏解锁后查看。')
    expect(free.followUpSuggestions).toEqual(['对方目前的顾虑是什么？'])
  })

  it('rejects reports missing a ninety day timeline', () => {
    const report = makeThread().fullReport
    const timelineWithoutNinetyDays = {
      sevenDays: report.timeline.sevenDays,
      thirtyDays: report.timeline.thirtyDays,
    }

    expect(parseReportJson(JSON.stringify({ ...report, timeline: timelineWithoutNinetyDays }), 'liuyao')).toBeNull()
  })

  it('rejects reports whose method does not match the requested method', () => {
    const report = makeThread().fullReport

    expect(parseReportJson(JSON.stringify({ ...report, divinationBasis: { ...report.divinationBasis, method: 'qimen' } }), 'liuyao')).toBeNull()
  })

  it('rejects reports whose method label does not match the requested method', () => {
    const report = makeThread().fullReport

    expect(
      parseReportJson(JSON.stringify({ ...report, divinationBasis: { ...report.divinationBasis, methodLabel: '奇门决策' } }), 'liuyao'),
    ).toBeNull()
  })
})
