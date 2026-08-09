import { describe, expect, it } from 'vitest'

import { findLiuyaoMonthBanHe } from './monthBanHe'

describe('liuyao monthBanHe', () => {
  it('detects use-god branch half-combined by month first', () => {
    expect(
      findLiuyaoMonthBanHe({
        monthBranch: '申',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      monthBranch: '申',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoMonthBanHe({
        monthBranch: '午',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '申', '酉', '戌'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is half-combined by month', () => {
    expect(
      findLiuyaoMonthBanHe({
        monthBranch: '丑',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      }),
    ).toBeUndefined()
  })
})
