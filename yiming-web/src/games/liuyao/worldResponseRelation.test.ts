import { describe, expect, it } from 'vitest'

import { findLiuyaoWorldResponseRelation } from './worldResponseRelation'

describe('liuyao worldResponseRelation', () => {
  it('detects 六冲 between world and response branches', () => {
    const relation = findLiuyaoWorldResponseRelation({
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
    })
    expect(relation).toEqual({
      kind: '六冲',
      worldYao: 1,
      responseYao: 4,
      worldBranch: '子',
      responseBranch: '午',
    })
  })

  it('detects 六合 between world and response branches', () => {
    const relation = findLiuyaoWorldResponseRelation({
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '丑', '申', '戌'],
    })
    expect(relation?.kind).toBe('六合')
    expect(relation?.worldBranch).toBe('子')
    expect(relation?.responseBranch).toBe('丑')
  })

  it('detects 六害 between world and response branches', () => {
    expect(
      findLiuyaoWorldResponseRelation({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '未', '申', '戌'],
      }),
    ).toEqual({
      kind: '六害',
      worldYao: 1,
      responseYao: 4,
      worldBranch: '子',
      responseBranch: '未',
    })
  })

  it('detects 相刑 between world and response branches', () => {
    expect(
      findLiuyaoWorldResponseRelation({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '卯', '申', '戌'],
      }),
    ).toEqual({
      kind: '相刑',
      worldYao: 1,
      responseYao: 4,
      worldBranch: '子',
      responseBranch: '卯',
    })
  })

  it('returns undefined when branches neither clash nor combine nor harm nor punish', () => {
    expect(
      findLiuyaoWorldResponseRelation({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '申', '戌', '午'],
      }),
    ).toBeUndefined()
  })
})
