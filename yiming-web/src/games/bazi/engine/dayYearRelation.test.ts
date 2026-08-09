import { describe, expect, it } from 'vitest'

import { findBaziDayYearRelation } from './dayYearRelation'

describe('bazi dayYearRelation', () => {
  it('detects 六冲', () => {
    expect(findBaziDayYearRelation({ dayBranch: '午', yearBranch: '子' })).toEqual({
      kind: '六冲',
      dayBranch: '午',
      yearBranch: '子',
    })
  })

  it('detects 六合', () => {
    expect(findBaziDayYearRelation({ dayBranch: '子', yearBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects 六害', () => {
    expect(findBaziDayYearRelation({ dayBranch: '午', yearBranch: '丑' })).toEqual({
      kind: '六害',
      dayBranch: '午',
      yearBranch: '丑',
    })
  })

  it('detects 相刑', () => {
    expect(findBaziDayYearRelation({ dayBranch: '子', yearBranch: '卯' })).toEqual({
      kind: '相刑',
      dayBranch: '子',
      yearBranch: '卯',
    })
  })

  it('detects 半合', () => {
    expect(findBaziDayYearRelation({ dayBranch: '子', yearBranch: '辰' })).toEqual({
      kind: '半合',
      dayBranch: '子',
      yearBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziDayYearRelation({ dayBranch: '子', yearBranch: '寅' })).toBeUndefined()
  })
})
