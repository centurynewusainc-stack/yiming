// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ConsultationRecordDetailPage from './ConsultationRecordDetailPage'
import { loadConsultationRecordDetail, type ConsultationRecordDetailState } from './recordDetailHelpers'
import { createMinimalBackendDetailRecord, createMinimalThread } from './testFactories'

vi.mock('../consultation/storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('../consultation/service', () => ({
  reconcileStaleBaziConsultationThread: vi.fn(async () => null),
  canChartBaziConsultationIntake: vi.fn(() => false),
}))

vi.mock('./recordDetailHelpers', async () => {
  const actual = await vi.importActual<typeof import('./recordDetailHelpers')>('./recordDetailHelpers')

  return {
    ...actual,
    loadConsultationRecordDetail: vi.fn(),
  }
})

const { getConsultationThread } = vi.mocked(await import('../consultation/storage'))
const { reconcileStaleBaziConsultationThread } = vi.mocked(await import('../consultation/service'))

interface RenderScenarioOptions {
  preloadedThread?: ReturnType<typeof createMinimalThread> | null
  loadedState: ConsultationRecordDetailState
}

const renderScenario = ({ preloadedThread = null, loadedState }: RenderScenarioOptions) => {
  getConsultationThread.mockReturnValue(preloadedThread)
  vi.mocked(loadConsultationRecordDetail).mockResolvedValue(loadedState)

  render(
    <MemoryRouter initialEntries={['/records/thread-record']}>
      <Routes>
        <Route path="/records/:threadId" element={<ConsultationRecordDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const createState = (overrides: Partial<ConsultationRecordDetailState>): ConsultationRecordDetailState => ({
  mode: 'local_no_owner',
  backendRecord: null,
  localThread: null,
  ...overrides,
})

describe('ConsultationRecordDetailPage', () => {
  beforeEach(() => {
    vi.mocked(loadConsultationRecordDetail).mockReset()
    vi.mocked(reconcileStaleBaziConsultationThread).mockReset()
    vi.mocked(reconcileStaleBaziConsultationThread).mockResolvedValue(null)
    getConsultationThread.mockReset()
    getConsultationThread.mockReturnValue(null)
  })

  afterEach(() => {
    cleanup()
  })

  it('reconciles stale bazi thread before loading detail', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'local_no_owner',
        localThread: createMinimalThread(),
      }),
    })

    await waitFor(() => {
      expect(reconcileStaleBaziConsultationThread).toHaveBeenCalledWith('thread-record')
    })
    await waitFor(() => {
      expect(loadConsultationRecordDetail).toHaveBeenCalledWith('thread-record')
    })
  })

  it('shows cloud-only detail with backend source messaging in backend_ready mode', async () => {
    const localThread = createMinimalThread()

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          preferredStyle: 'gentle',
          summary: '后端结论',
          detail: {
            verdict: { title: '后端判断', conclusion: '后端追问内容' },
            resultCard: null,
            whyThisMatters: null,
            evidence: {
              title: '术数依据',
              explanation: '后端依据',
              items: ['空话信号', '用神：应爻（6爻）', '应期窗口：7天'],
            },
            translation: { title: '白话解释', text: '后端解释' },
            actionLinks: [],
            timing: {},
            warnings: [],
          },
        }),
        localThread,
      }),
    })

    expect(await screen.findByText('当前查看的是云端记录')).toBeInTheDocument()
    expect(screen.getByText('云端报告摘要')).toBeInTheDocument()
    expect(screen.getByText(/不与本机追问历史合并/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '追问记录' })).not.toBeInTheDocument()
    expect(screen.getByText('感情关系')).toBeInTheDocument()
    expect(screen.getByText('六爻占问')).toBeInTheDocument()
    expect(screen.getByText('六爻阅读边界')).toBeInTheDocument()
    expect(screen.getByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getByText(/后端结论/)).toBeInTheDocument()
    expect(screen.getByText('后端追问内容')).toBeInTheDocument()
    expect(screen.getByText('用神：应爻（6爻）')).toBeInTheDocument()
    expect(screen.getByText('应期窗口：7天')).toBeInTheDocument()
    expect(screen.getByText('空话信号')).toBeInTheDocument()
    expect(screen.getByText('温和安抚')).toBeInTheDocument()
    expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText('当前查看的是本机记录')).not.toBeInTheDocument()
    expect(screen.queryByText('免费版结论：当前应先观察。')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '查看完整报告' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '查看并解锁报告' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '生成分享链接' })).not.toBeInTheDocument()
  })

  it('backend_ready keeps cloud narrative but restores follow-up when local is unlocked', async () => {
    const localThread = createMinimalThread({ isUnlocked: true, updatedAt: 100 })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          isUnlocked: true,
          updatedAt: 100,
          summary: '云端已同步摘要',
        }),
        localThread: null,
      }),
    })

    expect(await screen.findByText('当前查看的是云端记录')).toBeInTheDocument()
    expect(screen.getByText(/云端已同步摘要/)).toBeInTheDocument()
    expect(screen.queryByText(/深度版结论：当前仍有牵连/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '查看完整报告' })).toHaveAttribute(
      'href',
      '/consultation/thread-record/report',
    )
    expect(screen.getByRole('link', { name: '继续追问' })).toHaveAttribute(
      'href',
      '/consultation/thread-record/chat',
    )
    expect(screen.getByRole('button', { name: '生成分享链接' })).toBeInTheDocument()
  })

  it('shows unlocked local actions when loader prefers newer local over stale cloud', async () => {
    const localThread = createMinimalThread({ isUnlocked: true, updatedAt: 5000 })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('当前查看的是本机记录')).toBeInTheDocument()
    expect(screen.getByText(/深度版结论：当前仍有牵连/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '查看完整报告' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '继续追问' })).toBeInTheDocument()
  })

  it('shows backend error fallback messaging in local_backend_error mode', async () => {
    const localThread = createMinimalThread()

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_backend_error',
        localThread,
      }),
    })

    expect(await screen.findByText('云端记录暂时不可用，当前显示的是本机记录')).toBeInTheDocument()
    expect(screen.getByText(/免费版结论：当前应先观察/)).toBeInTheDocument()
  })

  it('shows local source messaging in local_no_owner mode', async () => {
    const localThread = createMinimalThread()

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('当前查看的是本机记录')).toBeInTheDocument()
    expect(screen.getByText(/免费版结论：当前应先观察/)).toBeInTheDocument()
    expect(screen.getByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getByText('用神：应爻（6爻）')).toBeInTheDocument()
    expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText('云端记录暂时不可用，当前显示的是本机记录')).not.toBeInTheDocument()
  })

  it('strips knowledge basis snippets from local detail titles', async () => {
    const localThread = createMinimalThread({
      intake: {
        category: 'relationship',
        question: '本地问题。知识依据：liuyao.yingqi-window',
        background: '',
        focusAreas: [],
      },
      freeReport: {
        ...createMinimalThread().freeReport,
        summary: {
          title: '本地标题。知识依据：liuyao.yingqi-window',
          conclusion: '免费版结论：当前应先观察。',
          confidence: '中等',
        },
      },
    })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByRole('heading', { level: 1, name: '本地标题。' })).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('strips knowledge basis snippets from backend detail titles', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          title: '云端标题。知识依据：liuyao.yingqi-window',
          summary: '后端结论。知识依据：liuyao.yingqi-window',
        }),
      }),
    })

    expect(await screen.findByRole('heading', { level: 1, name: '云端标题。' })).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
  })

  it('shows bazi skip banner and preferred style on local records', async () => {
    const localThread = createMinimalThread({
      intake: {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
        preferredStyle: 'gentle',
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
    })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('八字盘尚未生成')).toBeInTheDocument()
    expect(screen.getByText('综合运势')).toBeInTheDocument()
    expect(screen.getByText('出生信息不完整或格式无效，暂不生成八字盘')).toBeInTheDocument()
    expect(screen.getByText('温和安抚')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '去补全本机档案' })).toHaveAttribute('href', '/profile')
  })

  it('shows bazi skip banner and backfills program hint on backend records', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          method: 'bazi',
          category: 'fortune',
          title: '最近整体状态怎么样',
          summary: '后端结论',
          detail: {
            verdict: { title: '判断', conclusion: '先补全出生信息' },
            resultCard: null,
            whyThisMatters: null,
            evidence: {
              title: '术数依据',
              explanation: '出生信息不完整或格式无效，暂不生成八字盘。知识依据：bazi.day-master-strength',
              items: ['出生信息：待补全', '知识依据：bazi.day-master-strength'],
            },
            translation: { title: '白话解释', text: '先补档案' },
            actionLinks: [],
            timing: {},
            warnings: [],
          },
        }),
        localThread: null,
      }),
    })

    expect(await screen.findByText('八字盘尚未生成')).toBeInTheDocument()
    const skipBanner = screen.getByText('八字盘尚未生成').closest('[role="status"]')
    expect(skipBanner).toBeTruthy()
    expect(skipBanner).toHaveTextContent('出生信息不完整或格式无效，暂不生成八字盘')
    expect(skipBanner).not.toHaveTextContent('知识依据')
    expect(skipBanner).not.toHaveTextContent('bazi.day-master-strength')
    expect(screen.queryByText(/bazi\.day-master-strength/)).not.toBeInTheDocument()
    expect(screen.getByText(/程序线索：出生信息：待补全/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '去补全本机档案' })).toHaveAttribute('href', '/profile')
  })

  it('shows dream reading boundary on backend zhougong records', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          method: 'zhougong',
          category: 'dream',
          title: '梦到考试迟到',
          summary: '象征提醒',
          detail: {
            verdict: { title: '判断', conclusion: '先稳住节奏' },
            resultCard: null,
            whyThisMatters: null,
            evidence: { title: '术数依据', explanation: '梦象' },
            translation: { title: '白话解释', text: '象征提醒落到现实动作' },
            actionLinks: [],
            timing: {},
            warnings: [],
          },
        }),
        localThread: null,
      }),
    })

    expect(await screen.findByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/象征提醒与情绪底色/)).toBeInTheDocument()
  })

  it('rewrites knowledge basis on backend action links to framework labels', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          detail: {
            verdict: {
              title: '判断',
              conclusion: '先稳住节奏。知识依据：liuyao.yingqi-window',
            },
            resultCard: null,
            whyThisMatters: null,
            evidence: {
              title: '术数依据',
              explanation: '依据。知识依据：liuyao.yingqi-window',
              items: ['用神：应爻'],
            },
            translation: {
              title: '白话解释',
              text: '先观察。知识依据：liuyao.yingqi-window',
            },
            actionLinks: [
              {
                evidence: '知识依据：liuyao.yingqi-window',
                plainLanguage: '应期是观察窗口不是精确日期',
                action: '先记七天反馈',
              },
              {
                evidence: '用神：应爻',
                plainLanguage: '先看应爻是否站稳',
                action: '先发一条低压力消息',
              },
            ],
            timing: {},
            warnings: ['知识依据：liuyao.yingqi-window 不要写成精确日期'],
          },
        }),
        localThread: null,
      }),
    })

    expect(await screen.findByText('依据对应建议')).toBeInTheDocument()
    expect(screen.getByText('知识框架：应期观察窗口')).toBeInTheDocument()
    expect(screen.getAllByText('用神：应爻').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/先发一条低压力消息/)).toBeInTheDocument()
    expect(screen.getByText(/应期是观察窗口不是精确日期/)).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument()
    expect(screen.getByText(/先稳住节奏。/)).toBeInTheDocument()
  })

  it('sanitizes stale framework slugs and blank shells on backend evidence chips and action links', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          detail: {
            verdict: { title: '判断', conclusion: '先稳住节奏' },
            resultCard: null,
            whyThisMatters: null,
            evidence: {
              title: '术数依据',
              explanation: '依据说明',
              items: ['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻', '核心意象：'],
            },
            translation: { title: '白话解释', text: '先观察' },
            actionLinks: [
              {
                evidence: '知识框架：liuyao.yingqi-window',
                plainLanguage: '应期是观察窗口不是精确日期',
                action: '先记七天反馈',
              },
              {
                evidence: '伏吟：',
                plainLanguage: '不应展示空壳',
                action: '忽略',
              },
              {
                evidence: '用神：应爻',
                plainLanguage: '先看应爻是否站稳',
                action: '先发一条低压力消息',
              },
            ],
            timing: {},
            warnings: [],
          },
        }),
        localThread: null,
      }),
    })

    expect(await screen.findByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getAllByText('用神：应爻').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('知识框架：应期观察窗口').length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText('伏吟：')).not.toBeInTheDocument()
    expect(screen.queryByText('核心意象：')).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
    expect(screen.queryByText('不应展示空壳')).not.toBeInTheDocument()
    expect(screen.getByText(/先看应爻是否站稳/)).toBeInTheDocument()
  })

  it('replaces punctuation-only backend conclusion and drops empty result cards', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'backend_ready',
        backendRecord: createMinimalBackendDetailRecord({
          detail: {
            verdict: { title: '判断', conclusion: '—' },
            resultCard: {
              title: '重点结果',
              items: [
                { label: '用神', value: '—' },
                { label: '应期', value: '7天' },
              ],
            },
            whyThisMatters: null,
            evidence: { title: '术数依据', explanation: '用神落地', items: ['用神：应爻'] },
            translation: { title: '白话解释', text: '先观察' },
            actionLinks: [],
            timing: {},
            warnings: [],
          },
        }),
        localThread: null,
      }),
    })

    expect(
      await screen.findByText('当前摘要以程序盘面线索为主，完整结论解锁后查看。'),
    ).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
    expect(screen.getByText('7天')).toBeInTheDocument()
    expect(screen.queryByText('用神')).not.toBeInTheDocument()
  })

  it('recomputes local program chips from chart when fullReport only has blank shells', async () => {
    const localThread = createMinimalThread({
      divinationData: {
        originalHexagram: { name: '泽火革' },
        changedHexagram: { name: '雷火丰' },
        movingLines: [2, 5],
        worldYao: 3,
        responseYao: 6,
        useGod: { relation: '应爻', yaoPositions: [6] },
      },
      freeReport: {
        ...createMinimalThread().freeReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
          explanation: '污染说明。知识依据：liuyao.yingqi-window',
        },
      },
      fullReport: {
        ...createMinimalThread().fullReport,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
          explanation: '污染说明。知识依据：liuyao.yingqi-window',
        },
      },
    })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('程序盘面摘要')).toBeInTheDocument()
    expect(screen.getAllByText(/用神：应爻/).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText('伏吟：')).not.toBeInTheDocument()
    expect(screen.queryByText('核心意象：')).not.toBeInTheDocument()
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument()
    expect(screen.queryByText('污染说明')).not.toBeInTheDocument()
  })

  it('shows dream reading boundary on local zhougong records', async () => {
    const localThread = createMinimalThread({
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
      divinationData: {
        keywords: ['考试', '迟到'],
        fortune: 'neutral',
      },
    })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/不是预言/)).toBeInTheDocument()
  })

  it('shows palmistry reading boundary on local palmistry records', async () => {
    const localThread = createMinimalThread({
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
        headLine: '判断易被打断',
        heartLine: '情绪边界需收',
      },
    })

    renderScenario({
      preloadedThread: localThread,
      loadedState: createState({
        mode: 'local_no_owner',
        localThread,
      }),
    })

    expect(await screen.findByText('手相阅读边界')).toBeInTheDocument()
    expect(screen.getByText(/不是医疗诊断/)).toBeInTheDocument()
  })

  it('keeps the not-found empty state meaning intact', async () => {
    renderScenario({
      loadedState: createState({
        mode: 'not_found',
      }),
    })

    expect(await screen.findByText('没有找到这份咨询档案')).toBeInTheDocument()
    expect(screen.getByText('它可能已被清理，或本机没有保存这条记录。')).toBeInTheDocument()
  })

  it('shows loading state before record source is resolved', async () => {
    vi.mocked(loadConsultationRecordDetail).mockImplementation(
      () => new Promise(() => {
        /* pending */
      }),
    )

    render(
      <MemoryRouter initialEntries={['/records/thread-record']}>
        <Routes>
          <Route path="/records/:threadId" element={<ConsultationRecordDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('正在读取咨询档案')).toBeInTheDocument()
    expect(screen.queryByText('没有找到这份咨询档案')).not.toBeInTheDocument()
  })
})
