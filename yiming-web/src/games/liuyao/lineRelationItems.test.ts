import { describe, expect, it } from 'vitest'

import { firstLineRelationLabel, hasValidLineRelationItems } from './lineRelationItems'

describe('liuyao lineRelationItems', () => {
  it('treats empty shells as invalid', () => {
    expect(hasValidLineRelationItems([])).toBe(false)
    expect(hasValidLineRelationItems([{}])).toBe(false)
    expect(hasValidLineRelationItems([{ relation: '   ' }])).toBe(false)
    expect(hasValidLineRelationItems([{ relation: '—' }])).toBe(false)
    expect(firstLineRelationLabel([{}])).toBeNull()
    expect(firstLineRelationLabel([{ relation: '   ' }])).toBeNull()
    expect(firstLineRelationLabel([{ relation: '·' }, { relation: '日辰克动爻' }])).toBe('日辰克动爻')
  })

  it('accepts non-blank relation labels', () => {
    expect(hasValidLineRelationItems([{ relation: '变爻回头克' }])).toBe(true)
    expect(firstLineRelationLabel([{}, { relation: '  日辰克动爻  ' }])).toBe('日辰克动爻')
  })
})
