import { describe, expect, it } from 'vitest'

import { findBaziYearHourRelation } from './yearHourRelation'

describe('bazi yearHourRelation', () => {
  it('detects 六冲', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '午' })).toEqual({
      kind: '六冲',
      yearBranch: '子',
      hourBranch: '午',
    })
  })

  it('detects 六合', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects 六害', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '未' })).toEqual({
      kind: '六害',
      yearBranch: '子',
      hourBranch: '未',
    })
  })

  it('detects 相刑', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '卯' })).toEqual({
      kind: '相刑',
      yearBranch: '子',
      hourBranch: '卯',
    })
  })

  it('detects 半合', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '辰' })).toEqual({
      kind: '半合',
      yearBranch: '子',
      hourBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziYearHourRelation({ yearBranch: '子', hourBranch: '寅' })).toBeUndefined()
  })
})
