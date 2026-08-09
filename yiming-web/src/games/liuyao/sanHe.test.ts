import { describe, expect, it } from 'vitest'

import { findLiuyaoSanHe } from './sanHe'

describe('liuyao sanHe', () => {
  it('detects use-god with day and month forming 三合 first', () => {
    expect(
      findLiuyaoSanHe({
        dayBranch: '申',
        monthBranch: '辰',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      dayBranch: '申',
      monthBranch: '辰',
      label: '水局',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoSanHe({
        dayBranch: '午',
        monthBranch: '戌',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '申', '酉', '戌'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when day/month/key yao do not complete a set', () => {
    expect(
      findLiuyaoSanHe({
        dayBranch: '申',
        monthBranch: '午',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toBeUndefined()
  })
})
