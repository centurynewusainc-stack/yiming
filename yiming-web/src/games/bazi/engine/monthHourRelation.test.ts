import { describe, expect, it } from 'vitest'

import { findBaziMonthHourRelation } from './monthHourRelation'

describe('bazi monthHourRelation', () => {
  it('detects month-hour 六冲', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '子', hourBranch: '午' })).toEqual({
      kind: '六冲',
      monthBranch: '子',
      hourBranch: '午',
    })
  })

  it('detects month-hour 六合', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '子', hourBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects month-hour 六害', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '丑', hourBranch: '午' })).toEqual({
      kind: '六害',
      monthBranch: '丑',
      hourBranch: '午',
    })
  })

  it('detects month-hour 相刑', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '子', hourBranch: '卯' })).toEqual({
      kind: '相刑',
      monthBranch: '子',
      hourBranch: '卯',
    })
  })

  it('detects month-hour 半合', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '子', hourBranch: '辰' })).toEqual({
      kind: '半合',
      monthBranch: '子',
      hourBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziMonthHourRelation({ monthBranch: '子', hourBranch: '寅' })).toBeUndefined()
  })
})
