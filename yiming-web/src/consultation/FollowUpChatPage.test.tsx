// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import FollowUpChatPage from './FollowUpChatPage'
import type { ConsultationThread } from './types'

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('./service', () => ({
  addFollowUp: vi.fn(),
  reconcileStaleBaziConsultationThread: vi.fn(async () => null),
}))

import { getConsultationThread } from './storage'
import { addFollowUp, reconcileStaleBaziConsultationThread } from './service'

const makeUnlockedThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => ({
  id: 'thread-follow-up',
  intake: {
    category: 'dream',
    question: '梦到考试迟到',
    background: '',
    focusAreas: [],
    preferredStyle: 'deep',
  },
  recommendation: {
    method: 'zhougong',
    label: '周公解梦',
    reason: '梦境',
    alternatives: [],
  },
  divinationData: {
    keywords: ['考试'],
    fortune: 'neutral',
  },
  freeReport: {
    summary: { title: '判断', conclusion: '先观察', confidence: '中等' },
    divinationBasis: {
      method: 'zhougong',
      methodLabel: '周公解梦',
      coreSignals: ['核心意象：考试'],
      explanation: '程序梦象摘要',
    },
    situation: { currentState: '', hiddenFactors: [], opportunity: '', obstacle: '' },
    riskWarnings: [],
    actionPlan: { immediate: [], shortTerm: [], avoid: [] },
    timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
    followUpSuggestions: ['这梦在提醒什么？'],
  },
  fullReport: {
    summary: { title: '判断', conclusion: '先观察', confidence: '中等' },
    divinationBasis: {
      method: 'zhougong',
      methodLabel: '周公解梦',
      coreSignals: ['核心意象：考试'],
      explanation: '程序梦象摘要',
    },
    situation: { currentState: '', hiddenFactors: [], opportunity: '', obstacle: '' },
    riskWarnings: [],
    actionPlan: { immediate: [], shortTerm: [], avoid: [] },
    timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
    followUpSuggestions: ['这梦在提醒什么？'],
  },
  isUnlocked: true,
  followUpsRemaining: 2,
  messages: [],
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
})

describe('FollowUpChatPage', () => {
  beforeEach(() => {
    vi.mocked(getConsultationThread).mockReset()
    vi.mocked(reconcileStaleBaziConsultationThread).mockReset()
    vi.mocked(reconcileStaleBaziConsultationThread).mockImplementation(async (threadId: string) =>
      vi.mocked(getConsultationThread)(threadId),
    )
  })

  afterEach(() => {
    cleanup()
  })

  it('reconciles stale bazi thread on enter', async () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        intake: {
          category: 'fortune',
          question: '最近运势如何',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '综合运势',
          alternatives: [],
        },
        divinationData: {
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(reconcileStaleBaziConsultationThread).toHaveBeenCalledWith('thread-follow-up')
    })
  })

  it('disables follow-up actions while bazi reconcile is pending', async () => {
    let resolveReconcile: (value: ConsultationThread | null) => void = () => undefined
    const pending = new Promise<ConsultationThread | null>((resolve) => {
      resolveReconcile = resolve
    })
    const skipped = makeUnlockedThread({
      intake: {
        category: 'fortune',
        question: '最近运势如何',
        background: '',
        focusAreas: [],
      },
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '综合运势',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
      fullReport: {
        ...makeUnlockedThread().fullReport,
        followUpSuggestions: ['补档后第一问'],
      },
    })
    const charted = {
      ...skipped,
      divinationData: { dayMaster: '甲' },
    }

    vi.mocked(getConsultationThread).mockReturnValue(skipped)
    vi.mocked(reconcileStaleBaziConsultationThread).mockImplementation(() => pending)
    vi.mocked(addFollowUp).mockReturnValue(charted)

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText(/核对八字盘/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '补档后第一问' })).toBeDisabled()

    resolveReconcile(charted)
    vi.mocked(getConsultationThread).mockReturnValue(charted)

    await waitFor(() => {
      expect(screen.queryByText(/核对八字盘/)).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: '补档后第一问' })).not.toBeDisabled()
  })

  it('shows dream reading boundary and preferred style when unlocked', () => {
    vi.mocked(getConsultationThread).mockReturnValue(makeUnlockedThread())

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/不是预言/)).toBeInTheDocument()
    expect(screen.getByText(/深入分析/)).toBeInTheDocument()
    expect(screen.getByText('梦境解析')).toBeInTheDocument()
    expect(screen.getByText(/周公解梦/)).toBeInTheDocument()
    expect(screen.getByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getByText('核心意象：考试')).toBeInTheDocument()
  })

  it('shows palmistry reading boundary for palmistry threads', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        intake: {
          category: 'fortune',
          question: '最近状态怎么调',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '手相',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '主线尚稳',
          lifeLine: '承压节奏需观察',
        },
        fullReport: {
          ...makeUnlockedThread().fullReport,
          divinationBasis: {
            method: 'palmistry',
            methodLabel: '手相分析',
            coreSignals: ['掌纹整体：主线尚稳', '生命线：承压节奏需观察'],
            explanation: '程序主线提醒：先看承压、判断与情绪边界，不是医疗诊断。',
          },
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('手相阅读边界')).toBeInTheDocument()
    expect(screen.getAllByText(/不是医疗诊断/).length).toBeGreaterThan(0)
    expect(screen.getByText('综合运势')).toBeInTheDocument()
    expect(screen.getAllByText(/手相分析/).length).toBeGreaterThan(0)
    expect(screen.getByText(/议题行动/)).toBeInTheDocument()
  })

  it('sanitizes blank shells and stale framework slugs from follow-up program chips', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        fullReport: {
          ...makeUnlockedThread().fullReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻', '核心意象：'],
            explanation: '程序用神取应爻',
          },
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('用神：应爻')).toBeInTheDocument()
    expect(screen.getByText('知识框架：应期观察窗口')).toBeInTheDocument()
    expect(screen.queryByText('伏吟：')).not.toBeInTheDocument()
    expect(screen.queryByText('核心意象：')).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('recomputes follow-up program chips from chart when report only has blank shells', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测事业',
          alternatives: [],
        },
        divinationData: {
          useGod: { relation: '官鬼', yaoPositions: [3] },
          yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神爻发动'] },
        },
        fullReport: {
          ...makeUnlockedThread().fullReport,
          divinationBasis: {
            method: 'liuyao',
            methodLabel: '六爻占问',
            coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
            explanation: '污染假说明：应期窗口假象',
          },
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/用神：官鬼/)).toBeInTheDocument()
    expect(screen.queryByText('伏吟：')).not.toBeInTheDocument()
    expect(screen.queryByText('污染假说明：应期窗口假象')).not.toBeInTheDocument()
  })

  it('strips knowledge basis slugs from displayed follow-up messages', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        messages: [
          {
            id: 'msg_1',
            role: 'assistant',
            content: '先看反馈。知识依据：liuyao.yingqi-window 再观察。',
            createdAt: 1,
          },
        ],
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/先看反馈。/)).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument()
  })

  it('strips knowledge basis snippets from program surface explanation', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        fullReport: {
          ...makeUnlockedThread().fullReport,
          divinationBasis: {
            method: 'zhougong',
            methodLabel: '周公解梦',
            coreSignals: ['核心意象：考试'],
            explanation: '程序梦象摘要。知识依据：zhougong.dream-core-signals',
          },
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('程序梦象摘要。')).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/zhougong\.dream-core-signals/)).not.toBeInTheDocument()
  })

  it('strips knowledge basis snippets from suggested follow-up buttons', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        fullReport: {
          ...makeUnlockedThread().fullReport,
          followUpSuggestions: ['这梦在提醒什么？知识依据：zhougong.dream-core-signals'],
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: '这梦在提醒什么？' })).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/zhougong\.dream-core-signals/)).not.toBeInTheDocument()
  })

  it('hides punctuation-only suggested follow-up buttons', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        fullReport: {
          ...makeUnlockedThread().fullReport,
          followUpSuggestions: ['—', '···', '这梦在提醒什么？'],
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: '这梦在提醒什么？' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '—' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '···' })).not.toBeInTheDocument()
  })

  it('disables send for punctuation-only follow-up input', () => {
    vi.mocked(getConsultationThread).mockReturnValue(makeUnlockedThread())

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByPlaceholderText(/输入你的追问/), { target: { value: '————' } })
    expect(screen.getByRole('button', { name: '发送追问' })).toBeDisabled()
    expect(addFollowUp).not.toHaveBeenCalled()
  })

  it('strips knowledge basis snippets from original question', () => {
    vi.mocked(getConsultationThread).mockReturnValue(
      makeUnlockedThread({
        intake: {
          ...makeUnlockedThread().intake,
          question: '梦到考试迟到。知识依据：zhougong.dream-core-signals',
        },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-follow-up/chat']}>
        <Routes>
          <Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/原始问题：梦到考试迟到。/)).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
  })
})
