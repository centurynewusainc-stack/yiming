import { beforeEach, describe, expect, it, vi } from 'vitest'

import { pickFreshestConsultationThread, syncCreatedConsultationRecord } from './reportSyncHelpers'
import type { ConsultationThread } from './types'

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(),
}))

vi.mock('./shareApi', () => ({
  ensureAnonymousShareOwnerId: vi.fn(),
}))

vi.mock('../records/recordApi', () => ({
  syncConsultationRecord: vi.fn(),
}))

vi.mock('./storage', () => ({
  getConsultationThread: vi.fn(),
}))

import { getAnonymousUserId } from '../core/anonymousUser'
import { syncConsultationRecord } from '../records/recordApi'
import { ensureAnonymousShareOwnerId } from './shareApi'
import { getConsultationThread } from './storage'

const makeThread = (): ConsultationThread => ({
  id: 'thread_sync',
  intake: {
    category: 'relationship',
    question: '我们还有机会吗？',
    background: '背景信息',
    focusAreas: ['行动建议'],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '测试推荐',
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
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制'],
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
  fullReport: {
    summary: {
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制', '应爻不稳'],
      explanation: '完整依据。',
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
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1000,
  updatedAt: 2000,
})

describe('reportSyncHelpers', () => {
  beforeEach(() => {
    vi.mocked(getAnonymousUserId).mockReset()
    vi.mocked(ensureAnonymousShareOwnerId).mockReset()
    vi.mocked(syncConsultationRecord).mockReset()
    vi.mocked(getConsultationThread).mockReset()
  })

  it('creates an anonymous owner before syncing when one does not exist', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue(null)
    vi.mocked(ensureAnonymousShareOwnerId).mockResolvedValue('anon_created')
    vi.mocked(syncConsultationRecord).mockResolvedValue({ success: true, recordId: 'consult_1' })
    vi.mocked(getConsultationThread).mockReturnValue(null)

    await syncCreatedConsultationRecord(makeThread())

    expect(ensureAnonymousShareOwnerId).toHaveBeenCalledTimes(1)
    expect(syncConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        ownerId: 'anon_created',
      }),
    )
  })

  it('re-reads storage before sync so late async sync does not upload stale method', async () => {
    const stale = makeThread()
    const freshest: ConsultationThread = {
      ...stale,
      recommendation: {
        ...stale.recommendation,
        method: 'qimen',
        label: '奇门决策',
      },
      updatedAt: stale.updatedAt + 500,
      isUnlocked: true,
    }

    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(syncConsultationRecord).mockResolvedValue({ success: true, recordId: 'consult_1' })
    vi.mocked(getConsultationThread).mockReturnValue(freshest)

    await syncCreatedConsultationRecord(stale)

    expect(syncConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        thread: expect.objectContaining({
          method: 'qimen',
          isUnlocked: true,
          updatedAt: freshest.updatedAt,
        }),
      }),
    )
  })

  it('prefers passed thread when storage re-read is older after async ensure owner', async () => {
    const staleInStorage = makeThread()
    const passedFresh: ConsultationThread = {
      ...staleInStorage,
      recommendation: {
        ...staleInStorage.recommendation,
        method: 'qimen',
        label: '奇门决策',
      },
      isUnlocked: true,
      updatedAt: staleInStorage.updatedAt + 500,
    }

    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(syncConsultationRecord).mockResolvedValue({ success: true, recordId: 'consult_1' })
    vi.mocked(getConsultationThread).mockReturnValue(staleInStorage)

    await syncCreatedConsultationRecord(passedFresh)

    expect(syncConsultationRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        thread: expect.objectContaining({
          method: 'qimen',
          isUnlocked: true,
          updatedAt: passedFresh.updatedAt,
        }),
      }),
    )
  })

  it('pickFreshestConsultationThread returns newer of storage and passed thread', () => {
    const older = makeThread()
    const newer: ConsultationThread = {
      ...older,
      updatedAt: older.updatedAt + 100,
      isUnlocked: true,
    }

    vi.mocked(getConsultationThread).mockReturnValue(older)
    expect(pickFreshestConsultationThread(newer)).toBe(newer)

    vi.mocked(getConsultationThread).mockReturnValue(newer)
    expect(pickFreshestConsultationThread(older)).toBe(newer)
  })

  it('skips sync when re-read finds permanently skipped bazi chart', async () => {
    const stale = makeThread()
    const skippedBazi: ConsultationThread = {
      ...stale,
      recommendation: { ...stale.recommendation, method: 'bazi', label: '八字命理' },
      divinationData: { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' },
      updatedAt: stale.updatedAt + 100,
    }

    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(getConsultationThread).mockReturnValue(skippedBazi)

    await syncCreatedConsultationRecord(stale)

    expect(syncConsultationRecord).not.toHaveBeenCalled()
  })
})
