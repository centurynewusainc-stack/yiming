import { describe, expect, it, vi } from 'vitest'
import { resolveEinsteinCaseInsight, toHistoricalCaseInsight } from './historicalCase'
import type { ConsultationDetailRecord } from '../records/recordApi'

describe('historical case projection', () => {
  it('resolves the reviewed local snapshot without loading the backend in preview mode', async () => {
    const loadBackend = vi.fn()

    const insight = await resolveEinsteinCaseInsight(true, 'career', loadBackend)

    expect(insight.topic).toBe('career')
    expect(insight.method).toBe('reviewed-deepseek-snapshot')
    expect(insight.calculationVersion).toBeTruthy()
    expect(insight.sourceRefs?.length).toBeGreaterThan(0)
    expect(loadBackend).not.toHaveBeenCalled()
  })

  it('projects the stored verdict, deterministic evidence and timing for page display', () => {
    const record: ConsultationDetailRecord = {
      threadId: 'historical-albert-einstein-career-v1',
      ownerId: 'historical_case_albert_einstein_v1',
      method: 'bazi',
      category: 'career',
      title: '事业结构',
      summary: '已存储摘要',
      basisSignals: ['备用线索'],
      isUnlocked: true,
      updatedAt: 123,
      createdAt: 100,
      detail: {
        verdict: { title: 'DeepSeek 事业解读', conclusion: '劫财结构需要先看协作与资源边界。' },
        resultCard: null,
        whyThisMatters: null,
        evidence: { items: ['日主：丙', '十神：月劫财'], explanation: '四柱由程序计算。' },
        translation: {},
        actionLinks: [],
        timing: { summary: '7 / 30 / 90 天观察。' },
        warnings: ['不作为重大决策唯一依据。'],
      },
    }

    expect(toHistoricalCaseInsight('career', record)).toEqual({
      topic: 'career',
      threadId: record.threadId,
      title: 'DeepSeek 事业解读',
      conclusion: '劫财结构需要先看协作与资源边界。',
      summary: '已存储摘要',
      basisSignals: ['日主：丙', '十神：月劫财'],
      explanation: '四柱由程序计算。',
      timing: '7 / 30 / 90 天观察。',
      warnings: ['不作为重大决策唯一依据。'],
      method: 'bazi',
      updatedAt: 123,
    })
  })
})
