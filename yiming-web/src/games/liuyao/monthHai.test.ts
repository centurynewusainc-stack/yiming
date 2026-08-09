import { describe, expect, it } from 'vitest'

import { findLiuyaoMonthHai } from './monthHai'

describe('liuyao monthHai', () => {
  it('detects use-god branch harmed by month first', () => {
    expect(
      findLiuyaoMonthHai({
        monthBranch: '未',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      monthBranch: '未',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoMonthHai({
        monthBranch: '午',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '丑', '辰', '申', '酉', '戌'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is harmed by month', () => {
    expect(
      findLiuyaoMonthHai({
        monthBranch: '申',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
      }),
    ).toBeUndefined()
  })
})
