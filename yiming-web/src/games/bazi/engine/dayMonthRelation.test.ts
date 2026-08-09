import { describe, expect, it } from 'vitest'

import { findBaziDayMonthRelation } from './dayMonthRelation'

describe('bazi dayMonthRelation', () => {
  it('detects 六冲 between day and month branches', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '午', monthBranch: '子' })).toEqual({
      kind: '六冲',
      dayBranch: '午',
      monthBranch: '子',
    })
  })

  it('detects 六合 between day and month branches', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '子', monthBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects 六害 between day and month branches', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '午', monthBranch: '丑' })).toEqual({
      kind: '六害',
      dayBranch: '午',
      monthBranch: '丑',
    })
  })

  it('detects 相刑 between day and month branches', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '子', monthBranch: '卯' })).toEqual({
      kind: '相刑',
      dayBranch: '子',
      monthBranch: '卯',
    })
  })

  it('detects 半合 between day and month branches', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '子', monthBranch: '辰' })).toEqual({
      kind: '半合',
      dayBranch: '子',
      monthBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '子', monthBranch: '寅' })).toBeUndefined()
  })

  it('ignores punctuation-only branch shells', () => {
    expect(findBaziDayMonthRelation({ dayBranch: '—', monthBranch: '子' })).toBeUndefined()
    expect(findBaziDayMonthRelation({ dayBranch: '午', monthBranch: '·' })).toBeUndefined()
  })
})
