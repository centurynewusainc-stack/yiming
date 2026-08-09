import { beforeEach, describe, expect, it, vi } from 'vitest'

import { STORAGE_KEY } from '../core/anonymousUser'
import { createAnonymousUser, createPublicShareSnapshot, createShareSnapshot, getApiBase, getShareSnapshot, listShareSnapshots, revokeShareSnapshot, updateShareSnapshotExpiry } from './shareApi'
import type { ConsultationThread } from './types'

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

vi.mock('./service', () => ({
  reconcileStaleBaziConsultationThread: vi.fn(async (threadId: string) =>
    vi.mocked(getConsultationThread)(threadId),
  ),
}))

const { getConsultationThread } = vi.mocked(await import('./storage'))
const { reconcileStaleBaziConsultationThread } = vi.mocked(await import('./service'))
const fetchMock = vi.fn()

const createLocalStorageMock = (): Storage => {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => {
      store.clear()
    },
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

const localStorageMock = createLocalStorageMock()

const createWindowLocationMock = (origin: string, hostname: string) => ({
  location: { origin, hostname },
})

const makeThread = (): ConsultationThread => ({
  id: 'thread_share',
  intake: {
    category: 'relationship',
    question: '我和前任还有机会复合吗？这是很隐私的完整问题',
    background: '我们分开两个月，最近偶尔联系。',
    focusAreas: ['行动建议'],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '具体关系走向适合六爻。',
    alternatives: [],
  },
  divinationData: {
    originalHexagram: { name: '泽火革' },
    changedHexagram: { name: '雷火丰' },
    movingLines: [2, 5],
    worldYao: 3,
    responseYao: 6,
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
})

describe('shareApi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    fetchMock.mockReset()
    getConsultationThread.mockReset()
    getConsultationThread.mockReturnValue(null)
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', localStorageMock)
    vi.unstubAllGlobals()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', localStorageMock)
    localStorageMock.clear()
  })

  it('creates an anonymous user with the backend API', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'anon_backend', createdAt: 1, lastActiveAt: 1 }),
    })

    const user = await createAnonymousUser()

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/anonymous-users', { method: 'POST' })
    expect(user.id).toBe('anon_backend')
  })

  it('creates a share snapshot with the backend API', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'snapshot_1', sharePath: '/share/snapshot_1' }),
    })

    const result = await createShareSnapshot('anon_1', 'thread_1', {
      title: '一份感情关系咨询摘要',
      method: 'liuyao',
      methodLabel: '六爻占问',
      conclusion: '结论',
      basisSignals: ['信号一'],
      translation: '解释',
      action: '行动',
      timeline: '七天内',
      posterHook: '海报钩子',
    })

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/share-snapshots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        ownerId: 'anon_1',
        threadId: 'thread_1',
        snapshot: {
          title: '一份感情关系咨询摘要',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '结论',
          basisSignals: ['信号一'],
          translation: '解释',
          action: '行动',
          timeline: '七天内',
          posterHook: '海报钩子',
        },
        expiresInDays: 7,
      }),
    })
    expect(result.sharePath).toBe('/share/snapshot_1')
  })

  it('loads a public share snapshot by id', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'snapshot_1',
        title: '一份感情关系咨询摘要',
        methodLabel: '六爻占问',
        conclusion: '结论',
        basisSignals: ['信号一'],
        translation: '解释',
        action: '行动',
        timeline: '七天内',
        posterHook: '海报钩子',
        createdAt: 1,
        expiresAt: null,
      }),
    })

    const snapshot = await getShareSnapshot('snapshot_1')

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/share-snapshots/snapshot_1')
    expect(snapshot).toEqual({
      id: 'snapshot_1',
      title: '一份感情关系咨询摘要',
      methodLabel: '六爻占问',
      conclusion: '结论',
      basisSignals: ['信号一'],
      translation: '解释',
      action: '行动',
      timeline: '七天内',
      posterHook: '海报钩子',
      createdAt: 1,
      expiresAt: null,
    })
    expect('ownerId' in snapshot).toBe(false)
    expect('threadId' in snapshot).toBe(false)
  })

  it('lists, extends and revokes shares owned by the local anonymous identity', async () => {
    localStorage.setItem(STORAGE_KEY, 'anon_owner')
    const snapshot = {
      id: 'snapshot_1', title: '咨询摘要', method: 'liuyao', methodLabel: '六爻占问',
      conclusion: '结论', basisSignals: [], translation: '解释', action: '行动', timeline: '近期',
      posterHook: '先观察', createdAt: 1, expiresAt: 2,
    }
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [snapshot] })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...snapshot, expiresAt: 30 }) })
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => ({}) })

    await expect(listShareSnapshots()).resolves.toHaveLength(1)
    await expect(updateShareSnapshotExpiry('snapshot_1', 30)).resolves.toMatchObject({ expiresAt: 30 })
    await revokeShareSnapshot('snapshot_1')

    expect(fetchMock).toHaveBeenNthCalledWith(1, 'http://localhost:3001/api/share-snapshots?ownerId=anon_owner', { credentials: 'include' })
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'http://localhost:3001/api/share-snapshots/snapshot_1/expiry', expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ ownerId: 'anon_owner', expiresInDays: 30 }),
    }))
    expect(fetchMock).toHaveBeenNthCalledWith(3, 'http://localhost:3001/api/share-snapshots/snapshot_1', expect.objectContaining({ method: 'DELETE' }))
  })

  it('uses the dev backend origin when running from localhost:5173', () => {
    vi.stubGlobal('window', createWindowLocationMock('http://localhost:5173', 'localhost'))

    expect(getApiBase()).toBe('http://localhost:3001/api')
  })

  it('uses the current origin outside frontend dev', () => {
    vi.stubGlobal('window', createWindowLocationMock('https://example.com', 'example.com'))

    expect(getApiBase()).toBe('https://example.com/api')
  })

  it('recreates the anonymous user when the backend forgets a persisted id', async () => {
    localStorage.setItem(STORAGE_KEY, 'anon_stale')
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ error: 'Anonymous user not found' }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ id: 'anon_fresh', createdAt: 1, lastActiveAt: 1 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ id: 'snapshot_2', sharePath: '/share/snapshot_2' }),
      })

    const result = await createPublicShareSnapshot(makeThread())

    expect(result.sharePath).toBe('/share/snapshot_2')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('anon_fresh')
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'http://localhost:3001/api/share-snapshots', expect.any(Object))
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'http://localhost:3001/api/anonymous-users', { method: 'POST' })
    expect(fetchMock).toHaveBeenNthCalledWith(3, 'http://localhost:3001/api/share-snapshots', expect.any(Object))
  })

  it('rebuilds snapshot after ensure owner when reconcile stayed stale but storage unlocked', async () => {
    localStorage.setItem(STORAGE_KEY, 'anon_ready')
    const stale = makeThread()
    const fresh = {
      ...stale,
      updatedAt: stale.updatedAt + 500,
      isUnlocked: true,
      fullReport: {
        ...stale.freeReport,
        summary: {
          ...stale.freeReport.summary,
          conclusion: '异步期间解锁后的结论',
        },
        divinationBasis: {
          ...stale.freeReport.divinationBasis,
          coreSignals: ['用神：世爻', '伏吟：本宫'],
        },
      },
    }
    reconcileStaleBaziConsultationThread.mockResolvedValue(stale)
    getConsultationThread.mockReturnValue(fresh)
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'snapshot_after_owner', sharePath: '/share/snapshot_after_owner' }),
    })

    await createPublicShareSnapshot(stale)

    expect(reconcileStaleBaziConsultationThread).toHaveBeenCalledWith(stale.id)
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? '{}')) as {
      snapshot: { conclusion: string; basisSignals: string[] }
    }
    expect(body.snapshot.conclusion).toBe('异步期间解锁后的结论')
    expect(body.snapshot.basisSignals).toEqual(expect.arrayContaining(['用神：世爻']))
  })

  it('rebuilds snapshot from storage thread so stale locked React state cannot share free report', async () => {
    localStorage.setItem(STORAGE_KEY, 'anon_ready')
    const stale = makeThread()
    const fresh = {
      ...stale,
      updatedAt: stale.updatedAt + 500,
      isUnlocked: true,
      fullReport: {
        ...stale.freeReport,
        summary: {
          ...stale.freeReport.summary,
          conclusion: '解锁后深度结论',
        },
        divinationBasis: {
          ...stale.freeReport.divinationBasis,
          coreSignals: ['用神：应爻', '应期窗口：7天'],
        },
      },
    }
    getConsultationThread.mockReturnValue(fresh)
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'snapshot_fresh', sharePath: '/share/snapshot_fresh' }),
    })

    await createPublicShareSnapshot(stale)

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? '{}')) as {
      snapshot: { conclusion: string; basisSignals: string[] }
    }
    expect(body.snapshot.conclusion).toBe('解锁后深度结论')
    expect(body.snapshot.basisSignals).toEqual(expect.arrayContaining(['用神：应爻']))
  })

  it('reconciles stale skipped bazi before building public snapshot', async () => {
    localStorage.setItem(STORAGE_KEY, 'anon_ready')
    const stale = {
      ...makeThread(),
      recommendation: {
        method: 'bazi' as const,
        label: '八字命盘',
        reason: '测试',
        alternatives: [],
      },
      divinationData: {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      },
      freeReport: {
        ...makeThread().freeReport,
        divinationBasis: {
          method: 'bazi' as const,
          methodLabel: '八字命盘',
          coreSignals: ['出生信息：待补全'],
          explanation: '跳过',
        },
      },
    }
    const reconciled = {
      ...stale,
      updatedAt: stale.updatedAt + 200,
      isUnlocked: true,
      divinationData: { dayMaster: '甲' },
      fullReport: {
        ...stale.freeReport,
        summary: {
          ...stale.freeReport.summary,
          conclusion: '已排盘后的结论',
        },
        divinationBasis: {
          method: 'bazi' as const,
          methodLabel: '八字命盘',
          coreSignals: ['日主：甲', '月柱十神：正官'],
          explanation: '程序日主摘要',
        },
      },
    }
    reconcileStaleBaziConsultationThread.mockResolvedValue(reconciled)
    getConsultationThread.mockReturnValue(stale)
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'snapshot_bazi', sharePath: '/share/snapshot_bazi' }),
    })

    await createPublicShareSnapshot(stale)

    expect(reconcileStaleBaziConsultationThread).toHaveBeenCalledWith(stale.id)
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? '{}')) as {
      snapshot: { conclusion: string; basisSignals: string[] }
    }
    expect(body.snapshot.conclusion).toBe('已排盘后的结论')
    expect(body.snapshot.basisSignals).not.toContain('出生信息：待补全')
    expect(body.snapshot.basisSignals).toEqual(expect.arrayContaining([expect.stringContaining('日主')]))
  })
})
