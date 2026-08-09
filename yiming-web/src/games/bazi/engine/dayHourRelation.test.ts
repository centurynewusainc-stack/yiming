import { describe, expect, it } from 'vitest'

import { findBaziDayHourRelation } from './dayHourRelation'

describe('bazi dayHourRelation', () => {
  it('detects 六冲', () => {
    expect(findBaziDayHourRelation({ dayBranch: '午', hourBranch: '子' })).toEqual({
      kind: '六冲',
      dayBranch: '午',
      hourBranch: '子',
    })
  })

  it('detects 六合', () => {
    expect(findBaziDayHourRelation({ dayBranch: '子', hourBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects 六害', () => {
    expect(findBaziDayHourRelation({ dayBranch: '午', hourBranch: '丑' })).toEqual({
      kind: '六害',
      dayBranch: '午',
      hourBranch: '丑',
    })
  })

  it('detects 相刑', () => {
    expect(findBaziDayHourRelation({ dayBranch: '子', hourBranch: '卯' })).toEqual({
      kind: '相刑',
      dayBranch: '子',
      hourBranch: '卯',
    })
  })

  it('detects 半合', () => {
    expect(findBaziDayHourRelation({ dayBranch: '子', hourBranch: '辰' })).toEqual({
      kind: '半合',
      dayBranch: '子',
      hourBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziDayHourRelation({ dayBranch: '子', hourBranch: '寅' })).toBeUndefined()
  })
})
