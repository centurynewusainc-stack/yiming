import { describe, expect, it } from 'vitest'

import { getSixRelation, deriveSixRelationsForBranches, hasValidSixRelationStrings } from './sixRelations'

describe('liuyao sixRelations', () => {
  it('maps relations from the day-branch self element', () => {
    expect(getSixRelation('子', '子')).toBe('兄弟')
    expect(getSixRelation('子', '寅')).toBe('子孙')
    expect(getSixRelation('子', '午')).toBe('妻财')
    expect(getSixRelation('子', '巳')).toBe('妻财')
    expect(getSixRelation('子', '申')).toBe('父母')
    expect(getSixRelation('子', '丑')).toBe('官鬼')
  })

  it('derives six relations for six yao branches', () => {
    const result = deriveSixRelationsForBranches('子', ['子', '寅', '辰', '午', '申', '戌'])
    expect(result).toEqual(['兄弟', '子孙', '官鬼', '妻财', '父母', '官鬼'])
  })

  it('rejects blank sixRelations shells for program signals', () => {
    expect(hasValidSixRelationStrings([])).toBe(false)
    expect(hasValidSixRelationStrings(['', '   '])).toBe(false)
    expect(hasValidSixRelationStrings(['—', '·'])).toBe(false)
    expect(hasValidSixRelationStrings(['父母'])).toBe(true)
  })

  it('rejects blank branch shells instead of fabricating 土 relations', () => {
    expect(() => getSixRelation('子', '   ')).toThrow(/Invalid branch/)
    expect(() => deriveSixRelationsForBranches('  ', ['子', '寅', '辰', '午', '申', '戌'])).toThrow(
      /Invalid day branch/,
    )
  })
})
