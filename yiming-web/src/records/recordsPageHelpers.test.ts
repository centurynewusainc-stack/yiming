import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ConsultationThread } from '../consultation/types'
import type { ConsultationListItemRecord } from './recordApi'
import { loadConsultationRecords } from './recordsPageHelpers'
import { createMinimalThread } from './testFactories'

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(),
}))

vi.mock('../consultation/storage', () => ({
  getConsultationThreads: vi.fn(),
}))

vi.mock('../consultation/service', () => ({
  reconcileStaleBaziConsultationThread: vi.fn(async () => null),
}))

vi.mock('./recordApi', () => ({
  getConsultationRecords: vi.fn(),
}))

import { getAnonymousUserId } from '../core/anonymousUser'
import { reconcileStaleBaziConsultationThread } from '../consultation/service'
import { getConsultationThreads } from '../consultation/storage'
import { getConsultationRecords } from './recordApi'

const mockedGetAnonymousUserId = vi.mocked(getAnonymousUserId)
const mockedGetConsultationThreads = vi.mocked(getConsultationThreads)
const mockedGetConsultationRecords = vi.mocked(getConsultationRecords)
const mockedReconcile = vi.mocked(reconcileStaleBaziConsultationThread)

const createLocalThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => createMinimalThread({
  id: 'thread_local',
  intake: {
    category: 'relationship',
    question: '本机问题',
    background: '',
    focusAreas: [],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '',
    alternatives: [],
  },
  updatedAt: 2000,
  ...overrides,
})

const createBackendRecord = (
  overrides: Partial<ConsultationListItemRecord> = {},
): ConsultationListItemRecord => ({
  threadId: 'thread_1',
  ownerId: 'anon_1',
  method: 'liuyao',
  category: 'relationship',
  title: '后端标题',
  summary: '后端结论',
  isUnlocked: true,
  updatedAt: 1721260800000,
  ...overrides,
})

describe('loadConsultationRecords', () => {
  beforeEach(() => {
    mockedGetAnonymousUserId.mockReset()
    mockedGetConsultationThreads.mockReset()
    mockedGetConsultationRecords.mockReset()
    mockedReconcile.mockReset()
    mockedReconcile.mockResolvedValue(null)
  })

  it('reconciles stale bazi threads before returning local list', async () => {
    const localThreads = [createLocalThread({ id: 'thread_bazi' })]
    mockedGetAnonymousUserId.mockReturnValue(null)
    mockedGetConsultationThreads.mockReturnValue(localThreads)

    const state = await loadConsultationRecords()

    expect(mockedReconcile).toHaveBeenCalledWith('thread_bazi')
    expect(state.mode).toBe('local_no_owner')
    expect(state.localThreads).toEqual(localThreads)
  })

  it('returns backend_ready when backend records load successfully and are non-empty', async () => {
    const backendRecords = [createBackendRecord()]
    const localThreads = [createLocalThread({ id: 'thread_1' })]

    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue(backendRecords)
    mockedGetConsultationThreads.mockReturnValue(localThreads)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords).toHaveLength(1)
    expect(state.backendRecords[0].threadId).toBe('thread_1')
    expect(state.localThreads).toEqual([])
    expect(getConsultationThreads).toHaveBeenCalled()
  })

  it('appends local-only threads into backend_ready list when sync has not landed', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({ threadId: 'thread_cloud', updatedAt: 100 }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({ id: 'thread_local_only', updatedAt: 500 }),
    ])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords.map((item) => item.threadId)).toEqual([
      'thread_local_only',
      'thread_cloud',
    ])
    expect(state.backendRecords[0].ownerId).toBe('anon_1')
    expect(state.backendRecords[0].title).toBe('关系走势判断')
    expect(state.localThreads).toEqual([])
  })

  it('prefers newer unlocked local list item over stale locked cloud record', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        isUnlocked: false,
        updatedAt: 2,
        title: '云端锁定标题',
        summary: '云端锁定摘要',
        method: 'liuyao',
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        isUnlocked: true,
        updatedAt: 9999,
        recommendation: {
          method: 'bazi',
          label: '八字命理',
          reason: '',
          alternatives: [],
        },
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords).toHaveLength(1)
    expect(state.backendRecords[0].isUnlocked).toBe(true)
    expect(state.backendRecords[0].updatedAt).toBe(9999)
    expect(state.backendRecords[0].method).toBe('bazi')
    expect(state.backendRecords[0].title).toBe('关系走势判断')
    expect(state.localThreads).toEqual([])
  })

  it('keeps cloud list item when local is older and both share lock state', async () => {
    const backendRecords = [createBackendRecord({ threadId: 'thread_1', updatedAt: 100, isUnlocked: true })]
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue(backendRecords)
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({ id: 'thread_1', updatedAt: 50, isUnlocked: true }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].isUnlocked).toBe(true)
    expect(state.backendRecords[0].updatedAt).toBe(100)
    expect(state.backendRecords[0].summary).toBe('后端结论')
  })

  it('prefers unlocked local over newer locked cloud list item', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({ threadId: 'thread_1', updatedAt: 100, isUnlocked: false, summary: '云端锁定摘要' }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({ id: 'thread_1', updatedAt: 50, isUnlocked: true }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].isUnlocked).toBe(true)
    expect(state.backendRecords[0].updatedAt).toBe(50)
    expect(state.backendRecords[0].title).toBe('关系走势判断')
  })

  it('prefers unlocked local when updatedAt ties stale locked cloud record', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({ threadId: 'thread_1', updatedAt: 100, isUnlocked: false }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({ id: 'thread_1', updatedAt: 100, isUnlocked: true }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].isUnlocked).toBe(true)
    expect(state.backendRecords[0].updatedAt).toBe(100)
  })

  it('prefers local list item when method switch ties cloud updatedAt', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        updatedAt: 100,
        isUnlocked: true,
        method: 'liuyao',
        title: '六爻旧标题',
        summary: '六爻旧摘要',
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        updatedAt: 100,
        isUnlocked: true,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '',
          alternatives: [],
        },
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].method).toBe('qimen')
    expect(state.backendRecords[0].title).toBe('关系走势判断')
    expect(state.backendRecords[0].summary).not.toBe('六爻旧摘要')
  })

  it('prefers local list item when follow-up messages exist even if cloud updatedAt is newer', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        updatedAt: 150,
        isUnlocked: true,
        title: '云端标题',
        summary: '云端结论',
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        updatedAt: 100,
        isUnlocked: true,
        messages: [{ id: 'm1', role: 'user', content: '还要等吗？', createdAt: 100 }],
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords).toHaveLength(1)
    expect(state.backendRecords[0].title).toBe('关系走势判断')
    expect(state.backendRecords[0].summary).not.toBe('云端结论')
    expect(state.backendRecords[0].updatedAt).toBe(100)
  })

  it('prefers local list item when follow-up messages exist and updatedAt ties synced cloud', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        updatedAt: 100,
        isUnlocked: true,
        title: '后端标题',
        summary: '后端结论',
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        updatedAt: 100,
        isUnlocked: true,
        messages: [{ id: 'm1', role: 'user', content: '还要等吗？', createdAt: 100 }],
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords).toHaveLength(1)
    expect(state.backendRecords[0].title).toBe('关系走势判断')
    expect(state.backendRecords[0].summary).not.toBe('后端结论')
  })

  it('drops polluted AI basisSignals when local bare liuyao shell overrides cloud list', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        updatedAt: 2,
        isUnlocked: false,
        basisSignals: ['后端旧线索'],
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        updatedAt: 9999,
        isUnlocked: true,
        divinationData: { question: '测试问题' },
        freeReport: {
          ...createLocalThread().freeReport,
          divinationBasis: {
            ...createLocalThread().freeReport.divinationBasis,
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
          },
        },
        fullReport: {
          ...createLocalThread().fullReport,
          divinationBasis: {
            ...createLocalThread().fullReport.divinationBasis,
            coreSignals: ['六爻占问', '用神：妻财（3爻）', '应期窗口：7天'],
          },
        },
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].basisSignals).toEqual(['六爻占问'])
    expect(state.backendRecords[0].summary).not.toContain('程序线索：用神')
  })

  it('drops blank program shells when local list override projects basisSignals', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([
      createBackendRecord({
        threadId: 'thread_1',
        updatedAt: 2,
        isUnlocked: false,
        basisSignals: ['后端旧线索'],
      }),
    ])
    mockedGetConsultationThreads.mockReturnValue([
      createLocalThread({
        id: 'thread_1',
        updatedAt: 9999,
        isUnlocked: true,
        divinationData: {
          originalHexagram: { name: '泽火革' },
          changedHexagram: { name: '雷火丰' },
          movingLines: [2, 5],
          worldYao: 3,
          responseYao: 6,
          useGod: { relation: '应爻', yaoPositions: [6] },
        },
        freeReport: {
          ...createLocalThread().freeReport,
          divinationBasis: {
            ...createLocalThread().freeReport.divinationBasis,
            coreSignals: ['伏吟：', '世应六冲：', '核心意象：', '用神：应爻', '六爻占问'],
          },
        },
        fullReport: {
          ...createLocalThread().fullReport,
          divinationBasis: {
            ...createLocalThread().fullReport.divinationBasis,
            coreSignals: ['伏吟：', '世应六冲：', '核心意象：', '用神：应爻', '六爻占问'],
          },
        },
      }),
    ])

    const state = await loadConsultationRecords()

    expect(state.backendRecords[0].basisSignals).toEqual(['用神：应爻', '六爻占问'])
  })

  it('returns local_no_owner when no anonymous user exists and local threads exist', async () => {
    const localThreads = [createLocalThread()]

    mockedGetAnonymousUserId.mockReturnValue(null)
    mockedGetConsultationThreads.mockReturnValue(localThreads)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_no_owner')
    expect(state.backendRecords).toEqual([])
    expect(state.localThreads).toEqual(localThreads)
    expect(getConsultationRecords).not.toHaveBeenCalled()
  })

  it('returns local_only_empty when no anonymous user exists and local threads are empty', async () => {
    mockedGetAnonymousUserId.mockReturnValue(null)
    mockedGetConsultationThreads.mockReturnValue([])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_only_empty')
    expect(state.backendRecords).toEqual([])
    expect(state.localThreads).toEqual([])
    expect(getConsultationRecords).not.toHaveBeenCalled()
  })

  it('returns local_backend_error when backend load fails and falls back to local threads', async () => {
    const localThreads = [createLocalThread()]

    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationThreads.mockReturnValue(localThreads)
    mockedGetConsultationRecords.mockRejectedValue(new Error('backend down'))

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_backend_error')
    expect(state.backendRecords).toEqual([])
    expect(state.localThreads).toEqual(localThreads)
  })

  it('returns local_backend_empty_with_local when backend returns an empty list but local threads exist', async () => {
    const localThreads = [createLocalThread()]

    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationRecords.mockResolvedValue([])
    mockedGetConsultationThreads.mockReturnValue(localThreads)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_backend_empty_with_local')
    expect(state.backendRecords).toEqual([])
    expect(state.localThreads).toEqual(localThreads)
  })

  it('returns local_only_empty when both backend and local are empty', async () => {
    mockedGetAnonymousUserId.mockReturnValue('anon_1')
    mockedGetConsultationThreads.mockReturnValue([])
    mockedGetConsultationRecords.mockResolvedValue([])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_only_empty')
    expect(state.backendRecords).toEqual([])
    expect(state.localThreads).toEqual([])
  })
})
