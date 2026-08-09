import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getConsultationRecordDetail, getConsultationRecords, syncConsultationRecord } from './recordApi'

const fetchMock = vi.fn()

describe('recordApi', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal(
      'window',
      { location: { hostname: 'localhost', port: '5173', origin: 'http://localhost:5173' } } as unknown as Window & typeof globalThis,
    )
  })

  it('syncs a consultation record', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ success: true, recordId: 'consult_1' }) })

    const result = await syncConsultationRecord({ ownerId: 'anon_1', thread: { threadId: 'thread_1' } })

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerId: 'anon_1', thread: { threadId: 'thread_1' } }),
    })
    expect(result.recordId).toBe('consult_1')
  })

  it('loads a consultation list', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => [{ threadId: 'thread_1', ownerId: 'anon_1', method: 'liuyao', category: 'relationship', title: '摘要', summary: '结论', isUnlocked: false, updatedAt: 1 }],
    })

    const result = await getConsultationRecords('anon_1')

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations?ownerId=anon_1')
    expect(result).toHaveLength(1)
  })

  it('loads a consultation detail', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        threadId: 'thread_1',
        ownerId: 'anon_1',
        method: 'liuyao',
        category: 'relationship',
        title: '摘要',
        summary: '结论',
        isUnlocked: false,
        updatedAt: 1,
        createdAt: 1,
        detail: { verdict: {}, resultCard: null, whyThisMatters: null, evidence: {}, translation: {}, actionLinks: [], timing: {}, warnings: [] },
      }),
    })

    const result = await getConsultationRecordDetail('anon_1', 'thread_1')

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations/thread_1?ownerId=anon_1')
    expect(result.threadId).toBe('thread_1')
  })
})
