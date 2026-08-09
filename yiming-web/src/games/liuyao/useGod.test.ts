import { describe, expect, it } from 'vitest'

import { hasValidUseGodSignal, selectUseGod } from './useGod'

describe('liuyao useGod', () => {
  it('rejects blank useGod shells', () => {
    expect(hasValidUseGodSignal({})).toBe(false)
    expect(hasValidUseGodSignal({ relation: '   ', yaoPositions: [6] })).toBe(false)
    expect(hasValidUseGodSignal({ relation: '—', yaoPositions: [6] })).toBe(false)
    expect(hasValidUseGodSignal({ relation: '应爻', yaoPositions: [] })).toBe(false)
    expect(hasValidUseGodSignal({ relation: '应爻', yaoPositions: ['6'] })).toBe(false)
  })

  it('accepts non-blank relation with yao positions', () => {
    expect(hasValidUseGodSignal({ relation: '应爻', yaoPositions: [6] })).toBe(true)
  })

  it('selects 官鬼 for career/official categories', () => {
    expect(selectUseGod({ category: 'career', worldYao: 3, responseYao: 6, sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'] })).toEqual({
      relation: '官鬼',
      yaoPositions: [3],
      rule: 'category-map-v1',
    })
  })

  it('selects 妻财 for wealth and falls back to world yao when relation missing', () => {
    expect(
      selectUseGod({
        category: 'wealth',
        worldYao: 2,
        responseYao: 5,
        sixRelations: ['兄弟', '子孙', '官鬼', '父母', '父母', '父母'],
      }),
    ).toEqual({
      relation: '妻财',
      yaoPositions: [2],
      rule: 'category-map-v1-world-fallback',
      note: '卦中未见妻财，暂以世爻为用神参照',
    })
  })

  it('defaults to 用世 for unknown category', () => {
    expect(
      selectUseGod({
        category: 'other',
        worldYao: 1,
        responseYao: 4,
        sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      }),
    ).toEqual({
      relation: '世爻',
      yaoPositions: [1],
      rule: 'category-map-v1-world-default',
    })
  })

  it('selects 父母 for family and 妻财 for relationship when present', () => {
    expect(
      selectUseGod({
        category: 'family',
        worldYao: 1,
        responseYao: 4,
        sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      }),
    ).toEqual({
      relation: '父母',
      yaoPositions: [5, 6],
      rule: 'category-map-v1',
    })

    expect(
      selectUseGod({
        category: 'relationship',
        worldYao: 3,
        responseYao: 6,
        sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      }),
    ).toEqual({
      relation: '妻财',
      yaoPositions: [4],
      rule: 'category-map-v1',
    })
  })

  it('selects 官鬼 for fortune category', () => {
    expect(
      selectUseGod({
        category: 'fortune',
        worldYao: 2,
        responseYao: 5,
        sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      }),
    ).toEqual({
      relation: '官鬼',
      yaoPositions: [3],
      rule: 'category-map-v1',
    })
  })

  it('selects 父母 for dream category', () => {
    expect(
      selectUseGod({
        category: 'dream',
        worldYao: 1,
        responseYao: 4,
        sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      }),
    ).toEqual({
      relation: '父母',
      yaoPositions: [5, 6],
      rule: 'category-map-v1',
    })
  })
})
