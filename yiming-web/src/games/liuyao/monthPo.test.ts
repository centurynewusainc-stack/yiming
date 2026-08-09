import { describe, expect, it } from 'vitest'

import { findLiuyaoMonthPo } from './monthPo'

describe('liuyao monthPo', () => {
  it('detects use-god branch clashed by month first', () => {
    // 月建午冲子；用神在初爻子
    expect(
      findLiuyaoMonthPo({
        monthBranch: '午',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGodYaoPositions: [1],
      }),
    ).toEqual({
      role: '用神',
      yaoPosition: 1,
      yaoBranch: '子',
      monthBranch: '午',
    })
  })

  it('falls back to world then response', () => {
    expect(
      findLiuyaoMonthPo({
        monthBranch: '子',
        worldYao: 4,
        responseYao: 1,
        yaoBranches: ['寅', '辰', '申', '午', '戌', '子'],
        useGodYaoPositions: [1],
      })?.role,
    ).toBe('世爻')
  })

  it('returns undefined when no key yao is clashed by month', () => {
    expect(
      findLiuyaoMonthPo({
        monthBranch: '寅',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '丑', '辰', '午', '申', '戌'],
      }),
    ).toBeUndefined()
  })
})
