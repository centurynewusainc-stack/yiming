import { describe, expect, it } from 'vitest'

import { findBaziYearMonthRelation } from './yearMonthRelation'

describe('bazi yearMonthRelation', () => {
  it('detects 六冲', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '午' })).toEqual({
      kind: '六冲',
      yearBranch: '子',
      monthBranch: '午',
    })
  })

  it('detects 六合', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '丑' })?.kind).toBe('六合')
  })

  it('detects 六害', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '未' })).toEqual({
      kind: '六害',
      yearBranch: '子',
      monthBranch: '未',
    })
  })

  it('detects 相刑', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '卯' })).toEqual({
      kind: '相刑',
      yearBranch: '子',
      monthBranch: '卯',
    })
  })

  it('detects 半合', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '辰' })).toEqual({
      kind: '半合',
      yearBranch: '子',
      monthBranch: '辰',
    })
  })

  it('returns undefined when neither clash nor combine nor harm nor punish nor half-combine', () => {
    expect(findBaziYearMonthRelation({ yearBranch: '子', monthBranch: '寅' })).toBeUndefined()
  })
})
