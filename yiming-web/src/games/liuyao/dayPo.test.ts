import { describe, expect, it } from 'vitest'

import { findLiuyaoDayPo } from './dayPo'

describe('liuyao dayPo', () => {
  it('detects use-god branch clashed by day first', () => {
    expect(
      findLiuyaoDayPo({
        dayBranch: '午',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      dayBranch: '午',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoDayPo({
        dayBranch: '子',
        worldYao: 4,
        responseYao: 1,
        yaoBranches: ['寅', '辰', '申', '午', '戌', '子'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is clashed by day', () => {
    expect(
      findLiuyaoDayPo({
        dayBranch: '寅',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '丑', '辰', '午', '申', '戌'],
      }),
    ).toBeUndefined()
  })
})
