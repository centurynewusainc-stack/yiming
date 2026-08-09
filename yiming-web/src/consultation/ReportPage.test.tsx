import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ReportPage from './ReportPage'
import { ReportPageShareErrorAlert } from './ReportPageShareErrorAlert'
import { syncUnlockedConsultationRecord } from './reportSyncHelpers'
import type { ConsultationSyncPayload } from './recordSync'
import type { ConsultationReport, ConsultationThread } from './types'

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('./service', () => ({
  unlockConsultationThread: vi.fn(),
  reconcileStaleBaziConsultationThread: vi.fn(async () => null),
  canChartBaziConsultationIntake: vi.fn(() => false),
}))

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(),
}))

vi.mock('./shareApi', () => ({
  ensureAnonymousShareOwnerId: vi.fn(),
}))

vi.mock('./recordSync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./recordSync')>()
  return {
    ...actual,
    buildConsultationSyncPayload: vi.fn(),
    shouldSyncConsultationThread: vi.fn(() => true),
  }
})

vi.mock('../records/recordApi', () => ({
  syncConsultationRecord: vi.fn(),
}))

const { getConsultationThread } = vi.mocked(await import('./storage'))
const { getAnonymousUserId } = vi.mocked(await import('../core/anonymousUser'))
const { ensureAnonymousShareOwnerId } = vi.mocked(await import('./shareApi'))
const { buildConsultationSyncPayload } = vi.mocked(await import('./recordSync'))
const { syncConsultationRecord } = vi.mocked(await import('../records/recordApi'))

const report: ConsultationReport = {
  summary: {
    title: '关系走势判断',
    conclusion: '当前更适合先观察对方反馈，再决定是否主动推进。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['世爻受制', '应爻不稳', '动爻提示延迟'],
    explanation: '当前卦象显示互动节奏偏慢，需要先看对方真实反馈。',
  },
  situation: {
    currentState: '关系仍有回应空间，但推进阻力较大。',
    hiddenFactors: ['对方状态反复'],
    opportunity: '用低压力方式重新建立联系。',
    obstacle: '急于求成会放大误判。',
  },
  riskWarnings: ['不要连续追问', '不要把短期沉默直接解读为拒绝'],
  actionPlan: {
    immediate: ['先停一停，观察三天内反馈', '只发一次低压力消息'],
    shortTerm: ['根据回复质量决定下一步', '保留自己的节奏感'],
    avoid: ['情绪化追问'],
  },
  timeline: {
    sevenDays: '先看是否恢复基本互动。',
    thirtyDays: '再判断关系是否有继续推进的空间。',
    ninetyDays: '九十天内看是否适合继续投入。',
  },
  followUpSuggestions: ['对方最近真实压力点是什么？'],
}

const makeThread = (isUnlocked: boolean): ConsultationThread => ({
  id: 'thread-1',
  intake: {
    category: 'relationship',
    question: '我该主动联系吗？',
    background: '分开两周，偶尔联系。',
    focusAreas: ['行动建议'],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '关系问题适合用六爻观察短期互动与反馈。',
    alternatives: [],
  },
  divinationData: {
    originalHexagram: { name: '乾为天' },
    changedHexagram: { name: '天风姤' },
    movingLines: [1, 4],
    worldYao: 3,
    responseYao: 6,
  },
  freeReport: report,
  fullReport: report,
  isUnlocked,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1000,
  updatedAt: 1000,
})

const renderReportPage = (): string =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={['/consultation/thread-1/report']}>
      <Routes>
        <Route path="/consultation/:threadId/report" element={<ReportPage />} />
      </Routes>
    </MemoryRouter>,
  )

const evidenceHeading = '>术数依据</h2>'
const translationHeading = '>白话解释</h2>'

describe('ReportPage', () => {
  beforeEach(() => {
    getConsultationThread.mockReset()
    getAnonymousUserId.mockReset()
    ensureAnonymousShareOwnerId.mockReset()
    buildConsultationSyncPayload.mockReset()
    syncConsultationRecord.mockReset()
  })

  it('syncs unlocked consultation records when an anonymous user id exists', async () => {
    const thread = makeThread(true)
    const payload: ConsultationSyncPayload = {
      ownerId: 'anon_demo',
      thread: {
        threadId: 'thread-1',
        method: 'liuyao',
        category: 'relationship',
        title: '关系走势判断',
        summary: '当前更适合先观察对方反馈，再决定是否主动推进。',
        isUnlocked: true,
        updatedAt: 0,
        detail: {
          verdict: { title: '结论', conclusion: '当前更适合先观察对方反馈，再决定是否主动推进。', confidence: '中等' },
          resultCard: null,
          whyThisMatters: null,
          evidence: { title: '术数依据', items: ['世爻受制'], explanation: '当前卦象显示互动节奏偏慢，需要先看对方真实反馈。' },
          translation: { title: '白话解释', text: '先观察，再决定是否推进。' },
          actionLinks: [],
          timing: { title: '时间窗口', summary: '先看短期反馈。', reasons: [], windows: [] },
          warnings: [],
        },
      },
    }

    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationThread.mockReturnValue(thread)
    buildConsultationSyncPayload.mockReturnValue(payload)
    syncConsultationRecord.mockResolvedValue({ success: true })

    await syncUnlockedConsultationRecord(thread)

    expect(buildConsultationSyncPayload).toHaveBeenCalledWith('anon_demo', thread)
    expect(syncConsultationRecord).toHaveBeenCalledWith(payload)
  })

  it('creates an anonymous user id and syncs when one does not exist', async () => {
    const thread = makeThread(true)
    const payload: ConsultationSyncPayload = {
      ownerId: 'anon_created',
      thread: {
        threadId: 'thread-1',
        method: 'liuyao',
        category: 'relationship',
        title: '关系走势判断',
        summary: '当前更适合先观察对方反馈，再决定是否主动推进。',
        isUnlocked: true,
        updatedAt: 0,
        detail: {
          verdict: { title: '结论', conclusion: '当前更适合先观察对方反馈，再决定是否主动推进。', confidence: '中等' },
          resultCard: null,
          whyThisMatters: null,
          evidence: { title: '术数依据', items: ['世爻受制'], explanation: '当前卦象显示互动节奏偏慢，需要先看对方真实反馈。' },
          translation: { title: '白话解释', text: '先观察，再决定是否推进。' },
          actionLinks: [],
          timing: { title: '时间窗口', summary: '先看短期反馈。', reasons: [], windows: [] },
          warnings: [],
        },
      },
    }

    getAnonymousUserId.mockReturnValue(null)
    ensureAnonymousShareOwnerId.mockResolvedValue('anon_created')
    getConsultationThread.mockReturnValue(thread)
    buildConsultationSyncPayload.mockReturnValue(payload)
    syncConsultationRecord.mockResolvedValue({ success: true })

    await syncUnlockedConsultationRecord(thread)

    expect(ensureAnonymousShareOwnerId).toHaveBeenCalledTimes(1)
    expect(buildConsultationSyncPayload).toHaveBeenCalledWith('anon_created', thread)
    expect(syncConsultationRecord).toHaveBeenCalledWith(payload)
  })

  it('hides liuyao specialization details for locked reports', () => {
    getConsultationThread.mockReturnValue(makeThread(false))

    const markup = renderReportPage()

    expect(markup).not.toContain('六爻卦象结果')
    expect(markup).not.toContain('为什么这样看')
    expect(markup).not.toContain('为什么先看这个时间窗口')
    expect(markup).not.toContain('依据对应建议')
    expect(markup).not.toContain('误判提醒')
    expect(markup).not.toContain(evidenceHeading)
    expect(markup).not.toContain(translationHeading)
    expect(markup).toContain('程序盘面摘要（免费）')
    expect(markup).toContain('深度报告待解锁')
    expect(markup).toContain('感情关系')
    expect(markup).toContain('议题行动')
    expect(markup).toContain('世爻受制')
    expect(markup).toContain('本卦')
    expect(markup).toContain('乾为天')
    expect(markup).toContain('表达风格：专业清晰')
  })

  it('hides knowledge basis slugs from free program surface chips', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(false),
      freeReport: {
        ...makeThread(false).freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['知识依据：liuyao.yingqi-window', '用神：应爻', '应期窗口：7天'],
          explanation: '程序用神取应爻',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('程序盘面摘要（免费）')
    expect(markup).toContain('用神：应爻')
    expect(markup).not.toContain('知识依据：liuyao.yingqi-window')
    expect(markup).toContain('知识框架：应期观察窗口')
  })

  it('drops blank shells and stale framework slugs from free program surface chips', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(false),
      freeReport: {
        ...makeThread(false).freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻', '核心意象：'],
          explanation: '程序用神取应爻',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('用神：应爻')
    expect(markup).toContain('知识框架：应期观察窗口')
    expect(markup).not.toContain('伏吟：')
    expect(markup).not.toContain('核心意象：')
    expect(markup).not.toContain('liuyao.yingqi-window')
  })

  it('strips mid-prose blank embeds from free timeline sevenDays', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(false),
      freeReport: {
        ...makeThread(false).freeReport,
        timeline: {
          ...makeThread(false).freeReport.timeline,
          sevenDays: '近七天宜观察。程序线索：用神：—。再小步验证。',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('近七天宜观察')
    expect(markup).toContain('再小步验证')
    expect(markup).not.toContain('程序线索：用神：—')
    expect(markup).not.toContain('用神：—')
  })

  it('strips knowledge basis snippets from free and unlocked report prose', () => {
    const polluted = {
      ...report,
      summary: {
        ...report.summary,
        title: '关系走势判断。知识依据：liuyao.yingqi-window',
        conclusion: '先观察反馈。知识依据：liuyao.yingqi-window',
      },
      divinationBasis: {
        ...report.divinationBasis,
        explanation: '程序用神取应爻。知识依据：liuyao.yingqi-window',
      },
      timeline: {
        ...report.timeline,
        sevenDays: '先看是否恢复基本互动。知识依据：liuyao.yingqi-window',
        thirtyDays: '再判断关系是否有继续推进的空间。知识依据：liuyao.yingqi-window',
        ninetyDays: '九十天内看是否适合继续投入。知识依据：liuyao.yingqi-window',
      },
      actionPlan: {
        ...report.actionPlan,
        avoid: ['情绪化追问。知识依据：liuyao.yingqi-window'],
      },
      riskWarnings: ['不要连续追问。知识依据：liuyao.yingqi-window'],
    }

    getConsultationThread.mockReturnValue({
      ...makeThread(false),
      freeReport: polluted,
      fullReport: polluted,
    })

    const lockedMarkup = renderReportPage()
    expect(lockedMarkup).toContain('关系走势判断。')
    expect(lockedMarkup).toContain('先看是否恢复基本互动。')
    expect(lockedMarkup).toContain('程序用神取应爻。')
    expect(lockedMarkup).not.toContain('知识依据：liuyao.yingqi-window')
    expect(lockedMarkup).not.toContain('liuyao.yingqi-window')

    getConsultationThread.mockReturnValue({
      ...makeThread(true),
      freeReport: polluted,
      fullReport: polluted,
    })

    const unlockedMarkup = renderReportPage()
    expect(unlockedMarkup).toContain('关系走势判断。')
    expect(unlockedMarkup).toContain('避免：情绪化追问。')
    expect(unlockedMarkup).toContain('不要连续追问。')
    expect(unlockedMarkup).not.toContain('知识依据：liuyao.yingqi-window')
    expect(unlockedMarkup).not.toContain('liuyao.yingqi-window')
  })

  it('shows a birth-info banner when bazi chart was skipped', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(false),
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '综合运势',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
      freeReport: {
        ...makeThread(false).freeReport,
        summary: {
          title: '综合运势判断',
          conclusion: '八字盘尚未生成：请先补全性别与公历出生日期。',
          confidence: '需观察',
        },
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['出生信息：待补全'],
          explanation: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('八字盘尚未生成')
    expect(markup).toContain('出生信息不完整或格式无效，暂不生成八字盘')
    expect(markup).toContain('去补全本机档案')
    expect(markup).toContain('/profile')
  })

  it('shows liuyao specialization details for unlocked reports', () => {
    getConsultationThread.mockReturnValue(makeThread(true))

    const markup = renderReportPage()

    expect(markup).toContain('六爻卦象结果')
    expect(markup).toContain('乾为天')
    expect(markup).toContain('为什么这样看')
    expect(markup).toContain('为什么先看这个时间窗口')
    expect(markup).toContain('本次重点先看世应位置、动爻变化与当前主导力量。')
    expect(markup).toContain('先看 7 天与 30 天内的节奏变化，再决定是否继续推进。')
    expect(markup).toContain('依据对应建议')
    expect(markup).toContain(evidenceHeading)
    expect(markup).toContain(translationHeading)
    expect(markup).toContain('时间窗口')
    expect(markup).toContain('误判提醒')
    expect(markup).toContain('不要连续追问')
  })

  it('renders bazi specialized content through the shared skeleton', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(true),
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '长期方向适合八字。',
        alternatives: [],
      },
      divinationData: {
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
      fullReport: {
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
      },
      freeReport: {
        ...report,
        summary: {
          title: '长期方向判断',
          conclusion: '当前更适合稳步积累，再逐步扩大投入。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱'],
          explanation: '先看长期重心。',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('八字命理重点')
    expect(markup).toContain('日主')
    expect(markup).toContain('为什么这样看')
    expect(markup).toContain('为什么先看这个时间窗口')
  })

  it('renders qimen specialized content through the shared skeleton', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(true),
      recommendation: {
        method: 'qimen',
        label: '奇门决策',
        reason: '当前局势适合奇门判断。',
        alternatives: [],
      },
      divinationData: {
        dutyChief: '天辅',
        dutyDoor: '开门',
        palaces: [
          {
            position: 6,
            name: '六宫（乾）',
            direction: '西北',
            earthStem: '庚',
            heavenStem: '壬',
            star: '天辅',
            door: '开门',
            deity: '九天',
            isCenter: false,
          },
        ],
        keyPoints: ['先守后动'],
      },
      fullReport: {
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
      },
      freeReport: {
        ...report,
        summary: {
          title: '当前局势判断',
          conclusion: '当前更适合先试探，再决定是否扩大动作。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['开门得势'],
          explanation: '先看当前门象。',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('奇门局势重点')
    expect(markup).toContain('局势重心')
    expect(markup).toContain('值使门')
    expect(markup).toContain('开门')
    expect(markup).toContain('值符星')
    expect(markup).toContain('天辅')
    expect(markup).toContain('关键落宫')
    expect(markup).toContain('六宫（乾）')
    expect(markup).toContain('西北')
    expect(markup).toContain('行动方向')
    expect(markup).toContain('先守后动')
    expect(markup).toContain('为什么这样看')
    expect(markup).toContain('奇门更强调局势、时机和行动顺序，而不是只看单一结果。')
    expect(markup).toContain('为什么先看这个时间窗口')
    expect(markup).toContain('奇门更适合看局势变化和动作时机，所以时间窗口重点在“什么时候动更顺”。')
    expect(markup).toContain('依据对应建议')
    expect(markup).toContain(evidenceHeading)
    expect(markup).toContain(translationHeading)
  })

  it('renders zhougong specialized content through the shared skeleton', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(true),
      recommendation: {
        method: 'zhougong',
        label: '周公解梦',
        reason: '梦境问题适合周公解梦。',
        alternatives: [],
      },
      divinationData: {
        dreamDescription: '我梦见自己一直在追一个人，却总是回到旧房子里。',
        keywords: ['追逐', '旧房子'],
        symbolism: ['未完成事项', '旧事牵动'],
        categories: [{ id: 'emotions', name: '感情姻缘', description: '情感类', keywords: ['恋爱'], color: '#FF69B4' }],
        fortune: 'neutral',
      },
      fullReport: {
        ...report,
        summary: {
          title: '梦境提醒判断',
          conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
          explanation: '当前梦境重点在于反复意象和醒后残留感。',
        },
        situation: {
          currentState: '你最近可能在一件未处理完的事情上持续消耗。',
          hiddenFactors: ['压力还没有真正排解'],
          opportunity: '适合先面对最拖着你的那件现实事项。',
          obstacle: '如果继续回避，梦境和现实压力都可能反复出现。',
        },
      },
      freeReport: {
        ...report,
        summary: {
          title: '梦境提醒判断',
          conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['重复追逐'],
          explanation: '先看梦境的主意象。',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('周公解梦重点')
    expect(markup).toContain('梦境主题')
    expect(markup).toContain('感情姻缘')
    expect(markup).toContain('核心意象')
    expect(markup).toContain('追逐、旧房子')
    expect(markup).toContain('情绪底色')
    expect(markup).toContain('情绪中性')
    expect(markup).toContain('传统解释重心')
    expect(markup).toContain('有件还没真正收尾的事，正在持续占用你的注意力。')
    expect(markup).toContain('当前提醒方向')
    expect(markup).toContain('先停一停，观察三天内反馈')
    expect(markup).toContain('为什么这样看')
    expect(markup).toContain('解梦更强调反复意象、醒后情绪和现实里还没处理完的牵挂，不只是单看吉凶。')
    expect(markup).toContain('为什么先看这个时间窗口')
    expect(markup).toContain('解梦更适合观察情绪和现实变化会不会持续回返，而不是把时间窗当成精准预测。')
    expect(markup).toContain('解梦阅读边界')
    expect(markup).toContain('不是预言')
    expect(markup).toContain('依据对应建议')
    expect(markup).toContain(evidenceHeading)
    expect(markup).toContain(translationHeading)
  })

  it('renders palmistry specialized content through the shared skeleton', () => {
    getConsultationThread.mockReturnValue({
      ...makeThread(true),
      recommendation: {
        method: 'palmistry',
        label: '手相分析',
        reason: '手相问题适合用掌纹观察近期状态。',
        alternatives: [],
      },
      divinationData: {
        lineSummary: '三大主线整体可辨，但中段有干扰纹。',
        lifeLine: '较长但中段杂纹增多',
        headLine: '较直但有干扰纹',
        heartLine: '起伏较明显',
        notes: ['先稳住节奏', '减少分心'],
      },
      fullReport: {
        ...report,
        summary: {
          title: '手相状态判断',
          conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'palmistry',
          methodLabel: '手相分析',
          coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
          explanation: '当前手相重点在于主线状态和近期干扰纹。',
        },
        situation: {
          currentState: '你当前的整体状态并未失稳，但情绪和判断容易被额外事务打断。',
          hiddenFactors: ['近期分心较多'],
          opportunity: '适合先把节奏收回来，再处理最重要的一件事。',
          obstacle: '如果继续同时拉太多事情，会放大消耗。',
        },
      },
      freeReport: {
        ...report,
        summary: {
          title: '手相状态判断',
          conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
          confidence: '中等',
        },
        divinationBasis: {
          method: 'palmistry',
          methodLabel: '手相分析',
          coreSignals: ['生命线较长'],
          explanation: '先看掌纹主线状态。',
        },
      },
    })

    const markup = renderReportPage()

    expect(markup).toContain('手相分析重点')
    expect(markup).toContain('掌纹整体状态')
    expect(markup).toContain('三大主线整体可辨，但中段有干扰纹。')
    expect(markup).toContain('生命线特征')
    expect(markup).toContain('较长但中段杂纹增多')
    expect(markup).toContain('智慧线特征')
    expect(markup).toContain('较直但有干扰纹')
    expect(markup).toContain('感情线特征')
    expect(markup).toContain('起伏较明显')
    expect(markup).toContain('当前提醒方向')
    expect(markup).toContain('先稳住节奏')
    expect(markup).toContain('为什么这样看')
    expect(markup).toContain('手相分析更看重主线状态、干扰纹变化和近期消耗会不会持续放大。')
    expect(markup).toContain('为什么先看这个时间窗口')
    expect(markup).toContain('手相更适合看状态是否逐步稳定，不适合把掌纹解读成短期内立刻兑现的结果。')
    expect(markup).toContain('手相阅读边界')
    expect(markup).toContain('不是医疗诊断')
    expect(markup).toMatch(/寿命或疾病断言|启发式/)
    expect(markup).toContain('依据对应建议')
    expect(markup).toContain(evidenceHeading)
    expect(markup).toContain(translationHeading)
  })

  it('renders a visible share error alert when present', () => {
    const markup = renderToStaticMarkup(<ReportPageShareErrorAlert shareError="分享快照创建失败" />)

    expect(markup).toContain('role="alert"')
    expect(markup).toContain('分享快照创建失败')
  })

})
