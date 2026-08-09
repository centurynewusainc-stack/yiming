import { describe, expect, it } from 'vitest'

import { findLiuyaoDayHai } from './dayHai'

describe('liuyao dayHai', () => {
  it('detects use-god branch harmed by day first', () => {
    expect(
      findLiuyaoDayHai({
        dayBranch: '未',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      dayBranch: '未',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoDayHai({
        dayBranch: '午',
        worldYao: 2,
        responseYao: 6,
        yaoBranches: ['子', '丑', '辰', '申', '酉', '戌'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is harmed by day', () => {
    expect(
      findLiuyaoDayHai({
        dayBranch: '申',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
      }),
    ).toBeUndefined()
  })

  it('ignores punctuation-only day or yao branch shells', () => {
    expect(
      findLiuyaoDayHai({
        dayBranch: '—',
        worldYao: 1,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toBeUndefined()
    expect(
      findLiuyaoDayHai({
        dayBranch: '未',
        worldYao: 1,
        yaoBranches: ['—', '寅', '辰', '午', '酉', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toBeUndefined()
  })
})
