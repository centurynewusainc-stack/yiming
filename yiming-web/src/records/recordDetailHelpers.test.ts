import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadConsultationRecordDetail } from './recordDetailHelpers'
import { createMinimalBackendDetailRecord, createMinimalThread } from './testFactories'

vi.mock('../consultation/storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('../records/recordApi', () => ({
  getConsultationRecordDetail: vi.fn(),
}))

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(),
}))

const { getConsultationThread } = vi.mocked(await import('../consultation/storage'))
const { getConsultationRecordDetail } = vi.mocked(await import('../records/recordApi'))
const { getAnonymousUserId } = vi.mocked(await import('../core/anonymousUser'))

describe('loadConsultationRecordDetail', () => {
  beforeEach(() => {
    getConsultationThread.mockReset()
    getConsultationRecordDetail.mockReset()
    getAnonymousUserId.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('returns backend_ready when backend detail loads and local is not newer', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(createMinimalBackendDetailRecord({ updatedAt: 10 }))
    getConsultationThread.mockReturnValue(createMinimalThread({ isUnlocked: true, updatedAt: 10 }))

    const result = await loadConsultationRecordDetail('thread-record')

    expect(getConsultationRecordDetail).toHaveBeenCalledWith('anon_demo', 'thread-record')
    expect(getConsultationThread).toHaveBeenCalledWith('thread-record')
    expect(result.mode).toBe('backend_ready')
    expect(result.backendRecord?.title).toBe('后端标题')
    expect(result.localThread).toBeNull()
  })

  it('prefers newer unlocked local thread over stale locked cloud detail', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(
      createMinimalBackendDetailRecord({ isUnlocked: false, updatedAt: 2, summary: '云端锁定摘要' }),
    )
    getConsultationThread.mockReturnValue(createMinimalThread({ isUnlocked: true, updatedAt: 9999 }))

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.isUnlocked).toBe(true)
    expect(result.backendRecord).toBeNull()
  })

  it('prefers unlocked local detail over newer locked cloud detail', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(
      createMinimalBackendDetailRecord({ isUnlocked: false, updatedAt: 100, summary: '云端锁定摘要' }),
    )
    getConsultationThread.mockReturnValue(createMinimalThread({ isUnlocked: true, updatedAt: 50 }))

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.isUnlocked).toBe(true)
    expect(result.localThread?.updatedAt).toBe(50)
    expect(result.backendRecord).toBeNull()
  })

  it('prefers local detail when method switch ties cloud updatedAt', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(
      createMinimalBackendDetailRecord({
        method: 'liuyao',
        isUnlocked: true,
        updatedAt: 100,
        title: '六爻旧标题',
        summary: '六爻旧摘要',
      }),
    )
    getConsultationThread.mockReturnValue(
      createMinimalThread({
        isUnlocked: true,
        updatedAt: 100,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '',
          alternatives: [],
        },
      }),
    )

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.recommendation.method).toBe('qimen')
    expect(result.backendRecord).toBeNull()
  })

  it('prefers local detail when follow-up messages exist even if cloud updatedAt is newer', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(
      createMinimalBackendDetailRecord({ isUnlocked: true, updatedAt: 150, summary: '云端较新摘要' }),
    )
    getConsultationThread.mockReturnValue(
      createMinimalThread({
        isUnlocked: true,
        updatedAt: 100,
        messages: [{ id: 'm1', role: 'user', content: '还要等吗？', createdAt: 100 }],
      }),
    )

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.messages).toHaveLength(1)
    expect(result.backendRecord).toBeNull()
  })

  it('prefers local detail when follow-up messages exist and updatedAt ties synced cloud', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockResolvedValue(
      createMinimalBackendDetailRecord({ isUnlocked: true, updatedAt: 100 }),
    )
    getConsultationThread.mockReturnValue(
      createMinimalThread({
        isUnlocked: true,
        updatedAt: 100,
        messages: [{ id: 'm1', role: 'user', content: '还要等吗？', createdAt: 100 }],
      }),
    )

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.messages).toHaveLength(1)
    expect(result.backendRecord).toBeNull()
  })

  it('returns local_backend_error when backend detail load fails and a local thread exists', async () => {
    getAnonymousUserId.mockReturnValue('anon_demo')
    getConsultationRecordDetail.mockRejectedValue(new Error('boom'))
    getConsultationThread.mockReturnValue(createMinimalThread())

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_backend_error')
    expect(result.localThread?.id).toBe('thread-record')
    expect(result.backendRecord).toBeNull()
  })

  it('returns local_no_owner when no anonymous user exists and a local thread exists', async () => {
    getAnonymousUserId.mockReturnValue(null)
    getConsultationThread.mockReturnValue(createMinimalThread())

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('local_no_owner')
    expect(result.localThread?.id).toBe('thread-record')
    expect(result.backendRecord).toBeNull()
  })

  it('returns not_found when neither backend nor local record exists', async () => {
    getAnonymousUserId.mockReturnValue(null)
    getConsultationThread.mockReturnValue(null)

    const result = await loadConsultationRecordDetail('thread-record')

    expect(result.mode).toBe('not_found')
    expect(result.localThread).toBeNull()
    expect(result.backendRecord).toBeNull()
  })
})
