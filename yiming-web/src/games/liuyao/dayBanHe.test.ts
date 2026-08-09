import { describe, expect, it } from 'vitest'

import { findLiuyaoDayBanHe } from './dayBanHe'

describe('liuyao dayBanHe', () => {
  it('detects use-god branch half-combined by day first', () => {
    expect(
      findLiuyaoDayBanHe({
        dayBranch: '申',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      dayBranch: '申',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoDayBanHe({
        dayBranch: '午',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '申', '酉', '戌'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is half-combined by day', () => {
    expect(
      findLiuyaoDayBanHe({
        dayBranch: '丑',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      }),
    ).toBeUndefined()
  })
})
