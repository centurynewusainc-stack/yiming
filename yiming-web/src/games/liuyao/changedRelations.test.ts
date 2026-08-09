import { describe, expect, it } from 'vitest'

import { describeChangedLineRelations } from './changedRelations'

describe('liuyao changedRelations', () => {
  it('describes 回头克 when changed branch controls original', () => {
    // 原午火，变子水：水克火 → 变爻回头克
    expect(
      describeChangedLineRelations({
        movingLines: [2],
        originalBranches: ['子', '午', '辰', '申', '戌', '寅'],
        changedBranches: ['子', '子', '辰', '申', '戌', '寅'],
      }),
    ).toEqual([
      {
        yaoPosition: 2,
        originalBranch: '午',
        changedBranch: '子',
        relation: '变爻回头克',
      },
    ])
  })

  it('detects 回头生 when changed branch generates original', () => {
    expect(
      describeChangedLineRelations({
        movingLines: [1],
        originalBranches: ['寅', '午', '辰', '申', '戌', '子'],
        changedBranches: ['子', '午', '辰', '申', '戌', '子'],
      }),
    ).toEqual([
      {
        yaoPosition: 1,
        originalBranch: '寅',
        changedBranch: '子',
        relation: '变爻回头生',
      },
    ])
  })

  it('detects 变爻比和 when elements match', () => {
    expect(
      describeChangedLineRelations({
        movingLines: [4],
        originalBranches: ['子', '寅', '辰', '申', '戌', '午'],
        changedBranches: ['子', '寅', '辰', '酉', '戌', '午'],
      }),
    ).toEqual([
      {
        yaoPosition: 4,
        originalBranch: '申',
        changedBranch: '酉',
        relation: '变爻比和',
      },
    ])
  })

  it('returns empty for blank original or changed branch shells', () => {
    expect(
      describeChangedLineRelations({
        movingLines: [2],
        originalBranches: ['子', '  ', '辰', '申', '戌', '寅'],
        changedBranches: ['子', '子', '辰', '申', '戌', '寅'],
      }),
    ).toEqual([])
  })
})
