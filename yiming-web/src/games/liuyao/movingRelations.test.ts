import { describe, expect, it } from 'vitest'

import { describeMovingLineRelations } from './movingRelations'

describe('liuyao movingRelations', () => {
  it('describes generation and control between moving yao and day branch', () => {
    // 午火动，日辰子水：水克火 → 日辰克动爻
    expect(
      describeMovingLineRelations({
        movingLines: [2],
        yaoBranches: ['子', '午', '辰', '申', '戌', '寅'],
        dayBranch: '子',
      }),
    ).toEqual([
      {
        yaoPosition: 2,
        yaoBranch: '午',
        dayBranch: '子',
        relation: '日辰克动爻',
      },
    ])
  })

  it('returns empty when no moving lines', () => {
    expect(
      describeMovingLineRelations({
        movingLines: [],
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        dayBranch: '子',
      }),
    ).toEqual([])
  })

  it('describes mutual generation when moving yao generates day branch', () => {
    // 寅木动，日辰午火：木生火 → 动爻生日辰
    expect(
      describeMovingLineRelations({
        movingLines: [1],
        yaoBranches: ['寅', '午', '辰', '申', '戌', '子'],
        dayBranch: '午',
      }),
    ).toEqual([
      {
        yaoPosition: 1,
        yaoBranch: '寅',
        dayBranch: '午',
        relation: '动爻生日辰',
      },
    ])
  })

  it('returns empty for blank dayBranch or yaoBranch shells', () => {
    expect(
      describeMovingLineRelations({
        movingLines: [2],
        yaoBranches: ['子', '午', '辰', '申', '戌', '寅'],
        dayBranch: '   ',
      }),
    ).toEqual([])

    expect(
      describeMovingLineRelations({
        movingLines: [2],
        yaoBranches: ['子', '  ', '辰', '申', '戌', '寅'],
        dayBranch: '子',
      }),
    ).toEqual([])
  })
})
