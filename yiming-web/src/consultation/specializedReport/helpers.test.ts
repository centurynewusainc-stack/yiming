import { describe, expect, it } from 'vitest'

import { getCategoryTimingReasons, getPrimaryAction, isNonEmptyString } from './helpers'
import type { ConsultationReport } from '../types'

const emptyReport = {
  actionPlan: { immediate: [], shortTerm: [], avoid: [] },
} as unknown as ConsultationReport

describe('specializedReport helpers category alignment', () => {
  it('rejects blank and punctuation-only shells', () => {
    expect(isNonEmptyString('')).toBe(false)
    expect(isNonEmptyString('   ')).toBe(false)
    expect(isNonEmptyString('—')).toBe(false)
    expect(isNonEmptyString('·')).toBe(false)
    expect(isNonEmptyString('（）')).toBe(false)
    expect(isNonEmptyString(' 考试 ')).toBe(true)
    expect(isNonEmptyString('甲')).toBe(true)
  })

  it('drops punctuation-only fragments when joining sentences', async () => {
    const { joinSentences } = await import('./helpers')
    expect(joinSentences(['先观察反馈', '————', '····', '再做小动作'])).toBe(
      '先观察反馈。 再做小动作。',
    )
  })

  it('falls back to categoryImmediate when actionPlan is empty', () => {
    expect(getPrimaryAction(emptyReport, 0, 'wealth')).toMatch(/收益|止损|观察窗口/)
    expect(getPrimaryAction(emptyReport, 0, 'dream')).toMatch(/意象|未完成/)
  })

  it('returns category timing reason bullets', () => {
    expect(getCategoryTimingReasons('family')?.[0]).toMatch(/一件具体事项/)
    expect(getCategoryTimingReasons('career')?.[1]).toMatch(/关键条件/)
    expect(getCategoryTimingReasons('fortune')?.[0]).toMatch(/节奏|指标/)
    expect(getCategoryTimingReasons(undefined)).toBeNull()
  })
})
