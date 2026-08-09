// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import MethodRecommendationPage from './MethodRecommendationPage'
import { canChartBaziConsultationIntake, switchConsultationMethod } from './service'
import { getConsultationThread } from './storage'
import type { ConsultationThread } from './types'

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('./service', () => ({
  switchConsultationMethod: vi.fn(),
  reconcileStaleBaziConsultationThread: vi.fn(async (threadId: string) =>
    vi.mocked(getConsultationThread)(threadId),
  ),
  canChartBaziConsultationIntake: vi.fn(() => false),
}))

const makeThread = (): ConsultationThread =>
  ({
    id: 'thread-1',
    intake: {
      category: 'fortune',
      question: '最近整体状态怎么样',
      background: '',
      focusAreas: [],
    },
    recommendation: {
      method: 'liuyao',
      label: '六爻占问',
      reason: '默认使用六爻占问处理具体问题与近期趋势。',
      alternatives: [
        {
          method: 'qimen',
          label: '奇门决策',
          reason: '如果问题涉及选择、时机或行动策略，可用奇门决策。',
        },
      ],
    },
    divinationData: {
      useGod: { relation: '应爻', yaoPositions: [6] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神爻发动'] },
    },
    freeReport: {
      summary: { title: 't', conclusion: 'c', confidence: '中等' },
      divinationBasis: {
        method: 'liuyao',
        methodLabel: '六爻占问',
        coreSignals: ['空话', '用神：应爻（6爻）', '应期窗口：7天'],
        explanation: '程序用神与应期摘要',
      },
      situation: { currentState: '', hiddenFactors: [], opportunity: '', obstacle: '' },
      riskWarnings: [],
      actionPlan: { immediate: [], shortTerm: [], avoid: [] },
      timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
      followUpSuggestions: [],
    } as ConsultationThread['freeReport'],
    fullReport: {} as ConsultationThread['fullReport'],
    isUnlocked: false,
    followUpsRemaining: 1,
    messages: [],
    createdAt: 1,
    updatedAt: 1,
  }) as ConsultationThread

describe('MethodRecommendationPage', () => {
  beforeEach(() => {
    vi.mocked(getConsultationThread).mockReset()
    vi.mocked(switchConsultationMethod).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('allows switching to an alternative method on the page', async () => {
    const original = makeThread()
    const switched = {
      ...original,
      recommendation: {
        method: 'qimen' as const,
        label: '奇门决策',
        reason: '如果问题涉及选择、时机或行动策略，可用奇门决策。',
        alternatives: [
          {
            method: 'liuyao' as const,
            label: '六爻占问',
            reason: '切回原推荐的六爻占问。',
          },
        ],
      },
    }

    vi.mocked(getConsultationThread).mockReturnValue(original)
    vi.mocked(switchConsultationMethod).mockResolvedValue(switched)

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('六爻占问')).toBeInTheDocument()
    expect(screen.getByText('综合运势')).toBeInTheDocument()
    expect(screen.getByText('表达风格：')).toBeInTheDocument()
    expect(screen.getByText('专业清晰')).toBeInTheDocument()
    expect(screen.getByText(/议题行动/)).toBeInTheDocument()
    expect(screen.getByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getByText('用神：应爻（6爻）')).toBeInTheDocument()
    expect(screen.getByText('应期窗口：7天')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '改用奇门决策' }))

    await waitFor(() => {
      expect(switchConsultationMethod).toHaveBeenCalledWith('thread-1', 'qimen')
    })
    expect(await screen.findByRole('heading', { name: '奇门决策' })).toBeInTheDocument()
  })

  it('strips knowledge basis snippets from program surface explanation', () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      freeReport: {
        ...makeThread().freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['用神：应爻'],
          explanation: '程序用神与应期摘要。知识依据：liuyao.yingqi-window',
        },
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('程序用神与应期摘要。')).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('strips knowledge basis snippets from original question', () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      intake: {
        ...makeThread().intake,
        question: '最近整体状态怎么样。知识依据：liuyao.yingqi-window',
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('最近整体状态怎么样。')).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
  })

  it('hides punctuation-only question and background shells', () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      intake: {
        ...makeThread().intake,
        question: '—',
        background: '···',
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('（问题已隐藏）')).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
    expect(screen.queryByText('···')).not.toBeInTheDocument()
  })

  it('warns when recommended method is bazi without birth info', () => {
    vi.mocked(canChartBaziConsultationIntake).mockReturnValue(false)
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '综合运势且已有出生信息，适合用八字命盘看阶段节奏。',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('八字需要出生信息才能排盘')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '去补全本机档案' })).toHaveAttribute('href', '/profile')
  })

  it('does not warn bazi when anonymous profile can chart but intake birthInfo is empty', () => {
    vi.mocked(canChartBaziConsultationIntake).mockReturnValue(true)
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      intake: {
        category: 'fortune',
        question: '长期方向',
        background: '',
        focusAreas: [],
      },
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '综合运势适合八字。',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.queryByText('八字需要出生信息才能排盘')).not.toBeInTheDocument()
  })

  it('drops blank shells and stale framework slugs from program surface chips', () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      freeReport: {
        ...makeThread().freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻（6爻）', '核心意象：'],
          explanation: '程序用神取应爻',
        },
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getByText('用神：应爻（6爻）')).toBeInTheDocument()
    expect(screen.getByText('知识框架：应期观察窗口')).toBeInTheDocument()
    expect(screen.queryByText('伏吟：')).not.toBeInTheDocument()
    expect(screen.queryByText('核心意象：')).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('shows dream reading boundary when recommended method is zhougong', () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      ...makeThread(),
      intake: {
        category: 'dream',
        question: '梦到考试迟到',
        background: '',
        focusAreas: [],
      },
      recommendation: {
        method: 'zhougong',
        label: '周公解梦',
        reason: '梦境议题适合先抓意象与情绪底色。',
        alternatives: [],
      },
    })

    render(
      <MemoryRouter initialEntries={['/consultation/thread-1/method']}>
        <Routes>
          <Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText('梦境解析')).toBeInTheDocument()
    expect(screen.getByText(/象征提醒与情绪底色/)).toBeInTheDocument()
  })
})
