import { describe, expect, it } from 'vitest'

import { findLiuyaoMonthXing } from './monthXing'

describe('liuyao monthXing', () => {
  it('detects use-god 子卯刑 by month first', () => {
    expect(
      findLiuyaoMonthXing({
        monthBranch: '子',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '卯',
      monthBranch: '子',
    })
  })

  it('detects 自刑 when month and key yao share 辰午酉亥', () => {
    expect(
      findLiuyaoMonthXing({
        monthBranch: '酉',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [5],
      })?.yaoBranch,
    ).toBe('酉')
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoMonthXing({
        monthBranch: '丑',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '戌', '辰', '申', '午', '未'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is punished by month', () => {
    expect(
      findLiuyaoMonthXing({
        monthBranch: '申',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
      }),
    ).toBeUndefined()
  })
})
