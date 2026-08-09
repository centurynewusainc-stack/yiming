import { describe, expect, it } from 'vitest'

import { findLiuyaoHuaJinTui } from './huaJinTui'

describe('liuyao huaJinTui', () => {
  it('detects use-god moving line 化进 first', () => {
    expect(
      findLiuyaoHuaJinTui({
        movingLines: [1, 4],
        worldYao: 4,
        responseYao: 1,
        useGodYaoPositions: [1],
        changedRelations: [
          { yaoPosition: 1, originalBranch: '亥', changedBranch: '子' },
          { yaoPosition: 4, originalBranch: '子', changedBranch: '亥' },
        ],
      }),
    ).toEqual({
      kind: '化进',
      role: '用神',
      yaoPosition: 1,
      originalBranch: '亥',
      changedBranch: '子',
    })
  })

  it('falls back to world then response then any moving line', () => {
    expect(
      findLiuyaoHuaJinTui({
        movingLines: [2, 5],
        worldYao: 2,
        responseYao: 5,
        changedRelations: [
          { yaoPosition: 2, originalBranch: '午', changedBranch: '巳' },
          { yaoPosition: 5, originalBranch: '寅', changedBranch: '卯' },
        ],
      })?.role,
    ).toBe('世爻')

    expect(
      findLiuyaoHuaJinTui({
        movingLines: [5],
        worldYao: 1,
        responseYao: 5,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        changedBranches: ['丑', '卯', '巳', '未', '申', '亥'],
      }),
    ).toEqual({
      kind: '化退',
      role: '应爻',
      yaoPosition: 5,
      originalBranch: '酉',
      changedBranch: '申',
    })
  })

  it('returns undefined when no moving line matches 进神/退神', () => {
    expect(
      findLiuyaoHuaJinTui({
        movingLines: [1],
        worldYao: 1,
        responseYao: 4,
        changedRelations: [{ yaoPosition: 1, originalBranch: '子', changedBranch: '丑' }],
      }),
    ).toBeUndefined()
  })
})
