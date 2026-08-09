// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('./service', () => ({
  reconcileStaleBaziConsultationThread: vi.fn(async () => null),
}))

import { getConsultationThread } from './storage'
import { reconcileStaleBaziConsultationThread } from './service'
import SharePage, { ShareSummaryView, type SharePageSummary } from './SharePage'

const baseSummary = (overrides: Partial<SharePageSummary> = {}): SharePageSummary => ({
  title: '一份梦境解析咨询摘要',
  method: 'zhougong',
  methodLabel: '周公解梦',
  conclusion: '先稳住节奏',
  basisSignals: ['核心意象：考试'],
  translation: '象征提醒',
  action: '睡前复盘一件未完成的事',
  timeline: '七天内观察是否反复',
  posterHook: '把梦当提醒，不当预言',
  originalQuestionPreview: '梦境解析 · 具体问题已隐藏',
  ...overrides,
})

describe('ShareSummaryView', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows dream reading boundary for zhougong shares', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView summary={baseSummary()} />
      </MemoryRouter>,
    )

    expect(screen.getByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/不是预言/)).toBeInTheDocument()
    expect(screen.getByText('梦境解析')).toBeInTheDocument()
    expect(screen.getByText(/议题行动/)).toBeInTheDocument()
  })

  it('shows palmistry reading boundary for palmistry shares', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            title: '一份综合运势咨询摘要',
            method: 'palmistry',
            methodLabel: '手相分析',
            basisSignals: ['掌纹整体：主线尚稳'],
            posterHook: '先设一个可执行边界',
            originalQuestionPreview: '综合运势 · 具体问题已隐藏',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('手相阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/不是医疗诊断/)).toBeInTheDocument()
  })

  it('shows category chip when categoryLabel is present', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            categoryLabel: '感情关系',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('感情关系')).toBeInTheDocument()
  })

  it('ignores punctuation-only category and style chips', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            categoryLabel: '—',
            preferredStyle: 'gentle',
            preferredStyleLabel: '···',
            conclusion: '—',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.queryByText('—')).not.toBeInTheDocument()
    expect(screen.queryByText('···')).not.toBeInTheDocument()
    expect(screen.getByText('温和安抚')).toBeInTheDocument()
    expect(screen.getByText('当前摘要以程序盘面线索为主，完整结论解锁后查看。')).toBeInTheDocument()
  })

  it('strips knowledge basis snippets from share summary prose', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            title: '一份梦境解析咨询摘要。知识依据：zhougong.dream-core-signals',
            posterHook: '把梦当提醒。知识依据：zhougong.dream-core-signals',
            conclusion: '先稳住节奏。知识依据：zhougong.dream-core-signals',
            translation: '象征提醒。知识依据：zhougong.dream-core-signals',
            action: '睡前复盘一件未完成的事。知识依据：zhougong.dream-core-signals',
            timeline: '七天内观察是否反复。知识依据：zhougong.dream-core-signals',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('一份梦境解析咨询摘要。')
    expect(screen.getByText('把梦当提醒。')).toBeInTheDocument()
    expect(screen.getByText('先稳住节奏。')).toBeInTheDocument()
    expect(screen.getByText('象征提醒。')).toBeInTheDocument()
    expect(screen.getByText('睡前复盘一件未完成的事。')).toBeInTheDocument()
    expect(screen.getByText('七天内观察是否反复。')).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/zhougong\.dream-core-signals/)).not.toBeInTheDocument()
  })

  it('sanitizes blank shells and knowledge slugs from basisSignals display', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            basisSignals: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻'],
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('用神：应爻 / 知识框架：应期观察窗口')).toBeInTheDocument()
    expect(screen.queryByText(/伏吟：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('hides blank punctuation categoryActionHint when category cannot be resolved', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            title: '一份咨询摘要',
            categoryLabel: '',
            categoryActionHint: '议题行动：—',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.queryByText(/议题行动：—/)).not.toBeInTheDocument()
    expect(screen.queryByText(/议题行动/)).not.toBeInTheDocument()
  })

  it('shows preferredStyleLabel chip on share summary', () => {
    render(
      <MemoryRouter>
        <ShareSummaryView
          summary={baseSummary({
            preferredStyle: 'gentle',
            preferredStyleLabel: '温和安抚',
          })}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('温和安抚')).toBeInTheDocument()
  })
})

describe('SharePage', () => {
  afterEach(() => {
    cleanup()
    vi.mocked(getConsultationThread).mockReset()
    vi.mocked(reconcileStaleBaziConsultationThread).mockReset()
  })

  it('reconciles stale bazi thread on enter', async () => {
    vi.mocked(getConsultationThread).mockReturnValue({
      id: 'thread-share',
      intake: {
        category: 'fortune',
        question: '最近运势如何',
        background: '',
        focusAreas: [],
      },
      recommendation: {
        method: 'bazi',
        label: '八字命盘',
        reason: '测试',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
      freeReport: {
        summary: { title: 't', conclusion: 'c', confidence: '中等' },
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['出生信息：待补全'],
          explanation: '跳过',
        },
        situation: { currentState: '', hiddenFactors: [], opportunity: '', obstacle: '' },
        riskWarnings: [],
        actionPlan: { immediate: [], shortTerm: [], avoid: [] },
        timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
        followUpSuggestions: [],
      },
      fullReport: {
        summary: { title: 't', conclusion: 'c', confidence: '中等' },
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['出生信息：待补全'],
          explanation: '跳过',
        },
        situation: { currentState: '', hiddenFactors: [], opportunity: '', obstacle: '' },
        riskWarnings: [],
        actionPlan: { immediate: [], shortTerm: [], avoid: [] },
        timeline: { sevenDays: '', thirtyDays: '', ninetyDays: '' },
        followUpSuggestions: [],
      },
      isUnlocked: false,
      followUpsRemaining: 1,
      messages: [],
      createdAt: 1,
      updatedAt: 1,
    } as never)

    vi.mocked(reconcileStaleBaziConsultationThread).mockImplementation(async (threadId: string) =>
      vi.mocked(getConsultationThread)(threadId),
    )

    render(
      <MemoryRouter initialEntries={['/consultation/thread-share/share']}>
        <Routes>
          <Route path="/consultation/:threadId/share" element={<SharePage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(reconcileStaleBaziConsultationThread).toHaveBeenCalledWith('thread-share')
    })
  })
})
