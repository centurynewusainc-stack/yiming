import { describe, expect, it } from 'vitest'
import { buildShareSummary, posterHookFromProgramSignals } from './share'
import type { ConsultationMethod, ConsultationThread } from './types'

const validDivinationDataForMethod = (method: ConsultationMethod): unknown => {
  switch (method) {
    case 'liuyao':
      return {
        originalHexagram: { name: '泽火革' },
        changedHexagram: { name: '雷火丰' },
        movingLines: [2, 5],
        worldYao: 3,
        responseYao: 6,
      }
    case 'qimen':
      return { escapeType: 'yang', bureauNumber: 3 }
    case 'bazi':
      return { fourPillars: { day: { stem: '甲', branch: '子' } } }
    case 'zhougong':
      return { keywords: ['考试', '迟到'], fortune: 'neutral' }
    case 'palmistry':
      return { lifeLine: '承压节奏需观察' }
    default:
      return {}
  }
}

const makeThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => {
  const { recommendation: recommendationOverride, divinationData: divinationDataOverride, ...restOverrides } =
    overrides
  const recommendation = {
    method: 'liuyao' as const,
    label: '六爻占问',
    reason: '具体关系走向适合六爻。',
    alternatives: [],
    ...recommendationOverride,
  }

  return {
    id: 'thread_share',
    intake: {
      category: 'relationship',
      question: '我和前任还有机会复合吗？这是很隐私的完整问题',
      background: '我们分开两个月，最近偶尔联系。',
      focusAreas: ['行动建议'],
      ...overrides.intake,
    },
    freeReport: {
    summary: {
      title: '我和前任还有机会复合吗？这是很隐私的完整问题',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['六爻占问', '关系牵连'],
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
  fullReport: {} as ConsultationThread['fullReport'],
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1000,
  updatedAt: 1000,
  ...restOverrides,
  recommendation,
  divinationData:
    divinationDataOverride ?? validDivinationDataForMethod(recommendation.method),
  }
}

describe('buildShareSummary', () => {
  it('builds a privacy-safe share summary from the free report', () => {
    const summary = buildShareSummary(makeThread())

    expect(summary.title).toBe('一份感情关系咨询摘要')
    expect(summary.methodLabel).toBe('六爻占问')
    expect(summary.categoryLabel).toBe('感情关系')
    expect(summary.conclusion).toBe('当前仍有牵连，但不宜急推关系。')
    expect(summary.basisSignals).toEqual(['六爻占问', '关系牵连'])
    expect(summary.translation).toContain('可以低频试探')
    expect(summary.translation).toContain('主要阻力是：急于确认会增加压力')
    expect(summary.categoryActionHint).toMatch(/议题行动/)
    expect(summary.preferredStyleLabel).toBe('专业清晰')
    expect(summary.action).toBe('先稳定情绪；避免逼问结果。')
    expect(summary.timeline).toBe('七天内先观察。')
    expect(summary.posterHook).toBe('先低压力试探，再谈加码')
    expect(summary.originalQuestionPreview).not.toContain('前任')
    expect(summary.originalQuestionPreview).not.toContain('隐私')
  })

  it('carries preferredStyleLabel from intake into share summary and snapshot', () => {
    const thread = makeThread({
      intake: {
        category: 'career',
        question: '这次跳槽合适吗',
        background: '',
        focusAreas: [],
        preferredStyle: 'gentle',
      },
    })
    const summary = buildShareSummary(thread)
    expect(summary.preferredStyleLabel).toBe('温和安抚')
    expect(summary.categoryLabel).toBe('事业发展')
  })

  it('prefers program chart signals in share basis when present', () => {
    const summary = buildShareSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：应爻（6爻）', '应期窗口：7天'],
            explanation: '程序用神与应期摘要。',
          },
        },
      }),
    )

    expect(summary.basisSignals).toEqual(['用神：应爻（6爻）', '应期窗口：7天', '六爻占问'])
  })

  it('sanitizes blank shells and rewrites knowledge slugs in share basisSignals', () => {
    const summary = buildShareSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻', '核心意象：'],
            explanation: '程序摘要。',
          },
        },
      }),
    )

    expect(summary.basisSignals).toEqual(['用神：应爻', '知识框架：应期观察窗口'])
    expect(summary.basisSignals).not.toContain('伏吟：')
    expect(summary.basisSignals).not.toContain('核心意象：')
    expect(summary.basisSignals.join(' ')).not.toContain('liuyao.yingqi-window')
  })

  it('prefers dream program signals in share basis', () => {
    const summary = buildShareSummary(
      makeThread({
        intake: {
          category: 'dream',
          question: '梦到考试迟到',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '梦境',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'zhougong',
            methodLabel: '周公解梦',
            coreSignals: ['周公解梦', '核心意象：考试、迟到', '梦境主题：事业学业', '情绪底色：情绪中性'],
            explanation: '程序梦象摘要。',
          },
        },
      }),
    )

    expect(summary.basisSignals[0]).toContain('核心意象')
    expect(summary.basisSignals).toEqual(
      expect.arrayContaining([expect.stringContaining('情绪底色')]),
    )
    expect(summary.method).toBe('zhougong')
    expect(summary.posterHook).toBe('把梦当提醒，不当预言')
    expect(summary.title).toBe('一份梦境解析咨询摘要')
  })

  it('prefers bazi and qimen program signals with method-specific poster hooks', () => {
    const baziSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'fortune',
          question: '最近整体状态怎么样',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命盘',
            coreSignals: ['八字命盘', '日主：甲（偏弱）', '十神：月劫财', '通根：通根于月'],
            explanation: '程序八字摘要。',
          },
        },
      }),
    )
    expect(baziSummary.basisSignals[0]).toContain('日主')
    expect(baziSummary.basisSignals).toEqual(expect.arrayContaining([expect.stringContaining('十神')]))
    expect(baziSummary.posterHook).toBe('先稳住阶段节奏，再谈加减码')

    const qimenSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'career',
          question: '现在适合推进吗',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '值使门：开门（1宫）', '伏吟：巽天地盘同干', '局数：阳遁3局'],
            explanation: '程序奇门摘要。',
          },
        },
      }),
    )
    expect(qimenSummary.basisSignals).toEqual(
      expect.arrayContaining([
        expect.stringContaining('值使门'),
        expect.stringContaining('伏吟'),
      ]),
    )
    expect(qimenSummary.basisSignals[0]).toContain('伏吟')
    expect(qimenSummary.posterHook).toBe('先换入口，再决定是否加压')

    const fanYinSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'career',
          question: '现在适合推进吗',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '值使门：开门', '反吟：坎地盘甲见离天盘', '局数：阳遁3局'],
            explanation: '程序反吟摘要。',
          },
        },
      }),
    )
    expect(fanYinSummary.basisSignals[0]).toContain('反吟')
    expect(fanYinSummary.posterHook).toBe('先降压换入口，再小步试探')

    const doorPressureSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'career',
          question: '现在适合推进吗',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '值使门：杜门', '门迫：杜门临艮（木克土）'],
            explanation: '程序门迫摘要。',
          },
        },
      }),
    )
    expect(doorPressureSummary.basisSignals[0]).toContain('门迫')
    expect(doorPressureSummary.posterHook).toBe('先放缓加压，再换更顺的入口')

    const starPressureSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '值符星：天英', '星迫：天英临乾（火克金）'],
            explanation: '程序星迫摘要。',
          },
        },
      }),
    )
    expect(starPressureSummary.basisSignals[0]).toContain('星迫')
    expect(starPressureSummary.posterHook).toBe('先降压换策略口，再小范围试探')

    const kongWangSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '局数：阳遁3局', '空亡：时支戌（甲子旬）'],
            explanation: '程序空亡摘要。',
          },
        },
      }),
    )
    expect(kongWangSummary.basisSignals[0]).toContain('空亡')
    expect(kongWangSummary.posterHook).toBe('先验证再加压，别重仓硬冲')

    const jiXingSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '局数：阳遁3局', '击刑：戊临震'],
            explanation: '程序击刑摘要。',
          },
        },
      }),
    )
    expect(jiXingSummary.basisSignals[0]).toContain('击刑')
    expect(jiXingSummary.posterHook).toBe('先降压换入口，再小范围试探')

    const ruMuSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'qimen',
            methodLabel: '奇门决策',
            coreSignals: ['奇门决策', '局数：阳遁3局', '入墓：甲临坤'],
            explanation: '程序入墓摘要。',
          },
        },
      }),
    )
    expect(ruMuSummary.basisSignals[0]).toContain('入墓')
    expect(ruMuSummary.posterHook).toBe('先稳住再小范围试探，别硬冲')

    const worldClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：应爻', '世应六冲：世子应午'],
            explanation: '程序世应六冲摘要。',
          },
        },
      }),
    )
    expect(worldClashSummary.basisSignals[0]).toContain('世应六冲')
    expect(worldClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const worldHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：应爻', '世应六害：世子应未'],
            explanation: '程序世应六害摘要。',
          },
        },
      }),
    )
    expect(worldHaiSummary.basisSignals[0]).toContain('世应六害')
    expect(worldHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const worldXingSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：应爻', '世应相刑：世子应卯'],
            explanation: '程序世应相刑摘要。',
          },
        },
      }),
    )
    expect(worldXingSummary.basisSignals[0]).toContain('世应相刑')
    expect(worldXingSummary.posterHook).toBe('先降压对齐，再小步试探')

    const monthPoSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '月破：用神1爻子逢月午冲'],
            explanation: '程序月破摘要。',
          },
        },
      }),
    )
    expect(monthPoSummary.basisSignals[0]).toContain('月破')
    expect(monthPoSummary.posterHook).toBe('先稳住关键爻，再小步试探')

    const dayPoSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '日破：用神1爻子逢日午冲'],
            explanation: '程序日破摘要。',
          },
        },
      }),
    )
    expect(dayPoSummary.basisSignals[0]).toContain('日破')
    expect(dayPoSummary.posterHook).toBe('先稳住当日节奏，再小步试探')

    const huaJinSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '化进：用神1爻亥→子'],
            explanation: '程序化进摘要。',
          },
        },
      }),
    )
    expect(huaJinSummary.basisSignals[0]).toContain('化进')
    expect(huaJinSummary.posterHook).toBe('可小步加压验证，别一次梭哈')

    const dayBanHeSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '日半合：用神1爻子逢日申半合'],
            explanation: '程序日半合摘要。',
          },
        },
      }),
    )
    expect(dayBanHeSummary.basisSignals[0]).toContain('日半合')
    expect(dayBanHeSummary.posterHook).toBe('先小范围确认，再决定是否加码')

    const monthBanHeSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '月半合：用神1爻子逢月申半合'],
            explanation: '程序月半合摘要。',
          },
        },
      }),
    )
    expect(monthBanHeSummary.basisSignals[0]).toContain('月半合')
    expect(monthBanHeSummary.posterHook).toBe('先小范围确认，再决定是否加码')

    const dayHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '日害：用神1爻子逢日未害'],
            explanation: '程序日害摘要。',
          },
        },
      }),
    )
    expect(dayHaiSummary.basisSignals[0]).toContain('日害')
    expect(dayHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const monthHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '月害：用神1爻子逢月未害'],
            explanation: '程序月害摘要。',
          },
        },
      }),
    )
    expect(monthHaiSummary.basisSignals[0]).toContain('月害')
    expect(monthHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayXingSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '日刑：用神1爻卯逢日子刑'],
            explanation: '程序日刑摘要。',
          },
        },
      }),
    )
    expect(dayXingSummary.basisSignals[0]).toContain('日刑')
    expect(dayXingSummary.posterHook).toBe('先降压对齐，再小步试探')

    const monthXingSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '月刑：用神1爻卯逢月子刑'],
            explanation: '程序月刑摘要。',
          },
        },
      }),
    )
    expect(monthXingSummary.basisSignals[0]).toContain('月刑')
    expect(monthXingSummary.posterHook).toBe('先降压对齐，再小步试探')

    const sanHeSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '用神：妻财', '三合：用神1爻子·日申·月辰成水局'],
            explanation: '程序三合摘要。',
          },
        },
      }),
    )
    expect(sanHeSummary.basisSignals[0]).toContain('三合')
    expect(sanHeSummary.posterHook).toBe('先小范围确认，再决定是否加码')

    const dayMonthClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日月六冲：日午月子'],
            explanation: '程序日月六冲摘要。',
          },
        },
      }),
    )
    expect(dayMonthClashSummary.basisSignals[0]).toContain('日月六冲')
    expect(dayMonthClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayMonthHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日月六害：日午月丑'],
            explanation: '程序日月六害摘要。',
          },
        },
      }),
    )
    expect(dayMonthHaiSummary.basisSignals[0]).toContain('日月六害')
    expect(dayMonthHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayMonthXingSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日月相刑：日子月卯'],
            explanation: '程序日月相刑摘要。',
          },
        },
      }),
    )
    expect(dayMonthXingSummary.basisSignals[0]).toContain('日月相刑')
    expect(dayMonthXingSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayMonthBanHeSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日月半合：日申月子'],
            explanation: '程序日月半合摘要。',
          },
        },
      }),
    )
    expect(dayMonthBanHeSummary.basisSignals[0]).toContain('日月半合')
    expect(dayMonthBanHeSummary.posterHook).toBe('先小范围确认，再决定是否加码')

    const dayHourClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日时六冲：日午时子'],
            explanation: '程序日时六冲摘要。',
          },
        },
      }),
    )
    expect(dayHourClashSummary.basisSignals[0]).toContain('日时六冲')
    expect(dayHourClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayHourHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '日时六害：日午时丑'],
            explanation: '程序日时六害摘要。',
          },
        },
      }),
    )
    expect(dayHourHaiSummary.basisSignals[0]).toContain('日时六害')
    expect(dayHourHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayYearClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年日六冲：日午年子'],
            explanation: '程序年日六冲摘要。',
          },
        },
      }),
    )
    expect(dayYearClashSummary.basisSignals[0]).toContain('年日六冲')
    expect(dayYearClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const dayYearHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年日六害：日午年丑'],
            explanation: '程序年日六害摘要。',
          },
        },
      }),
    )
    expect(dayYearHaiSummary.basisSignals[0]).toContain('年日六害')
    expect(dayYearHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const monthHourClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '月时六冲：月子时午'],
            explanation: '程序月时六冲摘要。',
          },
        },
      }),
    )
    expect(monthHourClashSummary.basisSignals[0]).toContain('月时六冲')
    expect(monthHourClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const monthHourHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '月时六害：月丑时午'],
            explanation: '程序月时六害摘要。',
          },
        },
      }),
    )
    expect(monthHourHaiSummary.basisSignals[0]).toContain('月时六害')
    expect(monthHourHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const yearMonthClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年月六冲：年子月午'],
            explanation: '程序年月六冲摘要。',
          },
        },
      }),
    )
    expect(yearMonthClashSummary.basisSignals[0]).toContain('年月六冲')
    expect(yearMonthClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const yearMonthHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年月六害：年子月未'],
            explanation: '程序年月六害摘要。',
          },
        },
      }),
    )
    expect(yearMonthHaiSummary.basisSignals[0]).toContain('年月六害')
    expect(yearMonthHaiSummary.posterHook).toBe('先降压对齐，再小步试探')

    const yearHourClashSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年时六冲：年子时午'],
            explanation: '程序年时六冲摘要。',
          },
        },
      }),
    )
    expect(yearHourClashSummary.basisSignals[0]).toContain('年时六冲')
    expect(yearHourClashSummary.posterHook).toBe('先降压对齐，再小步试探')

    const yearHourHaiSummary = buildShareSummary(
      makeThread({
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'bazi',
            methodLabel: '八字命理',
            coreSignals: ['八字命理', '日主：戊', '年时六害：年子时未'],
            explanation: '程序年时六害摘要。',
          },
        },
      }),
    )
    expect(yearHourHaiSummary.basisSignals[0]).toContain('年时六害')
    expect(yearHourHaiSummary.posterHook).toBe('先降压对齐，再小步试探')
  })

  it('does not surface polluted AI signals for bare liuyao chart shells in share basis', () => {
    const summary = buildShareSummary(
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

    expect(summary.basisSignals.join(' ')).not.toMatch(/妻财|应期窗口|用神/)
    expect(summary.posterHook).toBe('先低压力试探，再谈加码')
  })

  it('does not let blank pattern shells override share poster hook', () => {
    const summary = buildShareSummary(
      makeThread({
        intake: {
          category: 'relationship',
          question: '还能复合吗',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '伏吟：', '世应六冲：', '门迫：'],
            explanation: '',
          },
        },
      }),
    )

    expect(summary.posterHook).toBe('先低压力试探，再谈加码')
  })

  it('ignores punctuation-only pattern shells in posterHookFromProgramSignals', () => {
    expect(posterHookFromProgramSignals(['门迫：', '伏吟：—', '星迫：·'], '默认钩子')).toBe('默认钩子')
    expect(
      posterHookFromProgramSignals(['门迫：杜门临艮（木克土）'], '默认钩子'),
    ).toBe('先放缓加压，再换更顺的入口')
  })

  it('does not surface blank dream/palmistry shells in share basisSignals', () => {
    const dreamSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'dream',
          question: '梦到考试',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'zhougong',
            methodLabel: '周公解梦',
            coreSignals: ['周公解梦', '核心意象：', '梦境主题：   ', '情绪底色：'],
            explanation: '',
          },
        },
      }),
    )
    expect(dreamSummary.basisSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^核心意象：\s*$/),
        expect.stringMatching(/^梦境主题：\s*$/),
        expect.stringMatching(/^情绪底色：\s*$/),
      ]),
    )
    expect(dreamSummary.basisSignals.every((signal) => signal.trim().endsWith('：') === false)).toBe(true)

    const palmSummary = buildShareSummary(
      makeThread({
        intake: {
          category: 'fortune',
          question: '最近状态',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'palmistry',
            methodLabel: '手相分析',
            coreSignals: ['手相分析', '生命线：', '智慧线：  ', '感情线：'],
            explanation: '',
          },
        },
      }),
    )
    expect(palmSummary.basisSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^生命线：\s*$/),
        expect.stringMatching(/^智慧线：\s*$/),
        expect.stringMatching(/^感情线：\s*$/),
      ]),
    )
  })

  it('uses palmistry-specific poster hook and prefers main-line signals', () => {
    const summary = buildShareSummary(
      makeThread({
        intake: {
          category: 'fortune',
          question: '最近状态怎么调',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试',
          alternatives: [],
        },
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'palmistry',
            methodLabel: '手相分析',
            coreSignals: ['手相分析', '掌纹整体：主线尚稳', '生命线：承压节奏需观察', '感情线：情绪边界需收'],
            explanation: '程序主线提醒。',
          },
        },
      }),
    )

    expect(summary.basisSignals[0]).toContain('掌纹整体')
    expect(summary.posterHook).toBe('先稳住阶段节奏，再谈加减码')
  })

  it('prefers liuyao world-response six-relation labels in share basis', () => {
    const summary = buildShareSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['六爻占问', '六亲：世官鬼·应父母', '六神：初爻青龙', '用神：应爻（6爻）'],
            explanation: '程序六亲摘要。',
          },
        },
      }),
    )

    expect(summary.basisSignals).toEqual(
      expect.arrayContaining([
        expect.stringContaining('六亲：世官鬼·应父母'),
        expect.stringContaining('用神'),
      ]),
    )
  })

  it('rewrites knowledge basis to framework labels and strips prose leaks', () => {
    const summary = buildShareSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '标题',
            conclusion: '先看反馈。知识依据：liuyao.yingqi-window 再观察。',
            confidence: '中等',
          },
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['知识依据：liuyao.yingqi-window'],
            explanation: '知识依据：liuyao.yingqi-window',
          },
          situation: {
            currentState: '观察中',
            hiddenFactors: [],
            opportunity: '可以低频试探。知识依据：liuyao.yingqi-window',
            obstacle: '急推会加压。',
          },
        },
      }),
    )

    expect(summary.basisSignals).toEqual(['知识框架：应期观察窗口'])
    expect(summary.conclusion).toBe('先看反馈。再观察。')
    expect(summary.conclusion).not.toMatch(/知识依据/)
    expect(summary.translation).not.toMatch(/知识依据/)
  })

  it('replaces punctuation-only share prose with safe fallbacks', () => {
    const summary = buildShareSummary(
      makeThread({
        freeReport: {
          ...makeThread().freeReport,
          summary: {
            title: '—',
            conclusion: '···',
            confidence: '中等',
          },
          situation: {
            currentState: '—',
            hiddenFactors: [],
            opportunity: '—',
            obstacle: '·',
          },
          actionPlan: {
            immediate: ['—'],
            shortTerm: ['—'],
            avoid: ['—'],
          },
          timeline: {
            sevenDays: '—',
            thirtyDays: '三十天内看趋势。',
            ninetyDays: '九十天内判断是否调整期待。',
          },
        },
      }),
    )

    expect(summary.conclusion).toBe('当前摘要以程序盘面线索为主，完整结论解锁后查看。')
    expect(summary.action).toBe('先把问题拆小，再选择低风险行动。')
    expect(summary.translation).toBe(
      '短期不适合直接摊牌，先看真实反馈，再决定要不要继续推进。',
    )
    expect(summary.timeline).toBe('先观察近期变化。')
  })

  it('builds a sanitized backend snapshot payload without leaking private fields', async () => {
    const share = await import('./share')
    const payload = share.buildShareSnapshotPayload(makeThread())

    expect(payload.title).toBe('一份感情关系咨询摘要')
    expect(payload.method).toBe('liuyao')
    expect(payload.methodLabel).toBe('六爻占问')
    expect(payload.categoryLabel).toBe('感情关系')
    expect(payload.preferredStyleLabel).toBe('专业清晰')
    expect(payload).not.toHaveProperty('background')
    expect(payload).not.toHaveProperty('analysis')
    expect(payload).not.toHaveProperty('messages')
    expect(payload).not.toHaveProperty('birthInfo')
    expect(payload).not.toHaveProperty('preciseBirth')
    expect(payload).not.toHaveProperty('timezone')
    expect(payload).not.toHaveProperty('latitude')
    expect(payload).not.toHaveProperty('longitude')
    expect(JSON.stringify(payload)).not.toContain('Asia/Shanghai')
  })
})
