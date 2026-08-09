import { describe, expect, it } from 'vitest'

import { findLiuyaoDayXing } from './dayXing'

describe('liuyao dayXing', () => {
  it('detects use-god 子卯刑 by day first', () => {
    expect(
      findLiuyaoDayXing({
        dayBranch: '子',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '卯',
      dayBranch: '子',
    })
  })

  it('detects 自刑 when day and key yao share 辰午酉亥', () => {
    expect(
      findLiuyaoDayXing({
        dayBranch: '酉',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [5],
      })?.yaoBranch,
    ).toBe('酉')
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoDayXing({
        dayBranch: '丑',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '戌', '辰', '申', '午', '未'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is punished by day', () => {
    expect(
      findLiuyaoDayXing({
        dayBranch: '申',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
      }),
    ).toBeUndefined()
  })
})
