import { describe, expect, it } from 'vitest'

import {
  hasValidQimenPalacesSignal,
  hasValidQimenUsefulGodSignal,
  readQimenUsefulGod,
  suggestUsefulGodPalace,
} from './usefulGod'

describe('qimen usefulGod palace heuristic', () => {
  it('rejects blank usefulGod shells for program signals', () => {
    for (const usefulGod of [
      {},
      { relationHint: '   ', palacePosition: 1, direction: '北' },
      { relationHint: '开门', palacePosition: 1, direction: '   ' },
      { relationHint: '—', palacePosition: 1, direction: '北' },
      { relationHint: '开门', palacePosition: 1, direction: '·' },
      { relationHint: '', palacePosition: 1, direction: '' },
      { relationHint: '开门', palacePosition: 0, direction: '坎' },
      { relationHint: '开门', palacePosition: 10, direction: '坎' },
      { relationHint: '开门', palacePosition: NaN, direction: '坎' },
      { relationHint: '开门', palacePosition: 1.5, direction: '坎' },
    ]) {
      expect(hasValidQimenUsefulGodSignal(usefulGod)).toBe(false)
      expect(readQimenUsefulGod(usefulGod)).toBeNull()
    }

    expect(hasValidQimenUsefulGodSignal({ relationHint: '开门', palacePosition: 6, direction: '西北' })).toBe(true)
    expect(readQimenUsefulGod({ relationHint: '  开门  ', palacePosition: 6, direction: '  西北  ' })).toEqual({
      relationHint: '开门',
      palacePosition: 6,
      direction: '西北',
    })
  })

  it('rejects blank palace shells for knowledge/program gates', () => {
    expect(hasValidQimenPalacesSignal([])).toBe(false)
    expect(hasValidQimenPalacesSignal([{}])).toBe(false)
    expect(hasValidQimenPalacesSignal([{ name: '坎' }])).toBe(false)
    expect(hasValidQimenPalacesSignal([{ position: 1 }])).toBe(true)
    expect(hasValidQimenPalacesSignal([{ heavenStem: '—', earthStem: '·' }])).toBe(false)
    expect(hasValidQimenPalacesSignal([{ heavenStem: '庚', earthStem: '庚' }])).toBe(true)
  })

  it('maps career to 开门宫 when present', () => {
    const result = suggestUsefulGodPalace({
      category: 'career',
      palaces: [
        { position: 1, door: '休门', direction: '北' },
        { position: 6, door: '开门', direction: '西北' },
      ],
    })
    expect(result).toEqual({
      method: 'qimen-useful-god-v1',
      relationHint: '开门',
      palacePosition: 6,
      direction: '西北',
      note: '事业议题优先观察开门所在宫位',
    })
  })

  it('falls back to duty door palace when mapped door missing', () => {
    const result = suggestUsefulGodPalace({
      category: 'wealth',
      dutyDoor: '生门',
      palaces: [
        { position: 8, door: '生门', direction: '东北' },
        { position: 2, door: '死门', direction: '西南' },
      ],
    })
    expect(result?.palacePosition).toBe(8)
    expect(result?.relationHint).toBe('生门')
  })

  it('maps family to 休门 and wealth to 生门 when present', () => {
    const family = suggestUsefulGodPalace({
      category: 'family',
      palaces: [
        { position: 1, door: '休门', direction: '北' },
        { position: 8, door: '生门', direction: '东北' },
      ],
    })
    expect(family).toEqual({
      method: 'qimen-useful-god-v1',
      relationHint: '休门',
      palacePosition: 1,
      direction: '北',
      note: '家庭议题优先观察休门所在宫位',
    })

    const wealth = suggestUsefulGodPalace({
      category: 'wealth',
      palaces: [
        { position: 1, door: '休门', direction: '北' },
        { position: 8, door: '生门', direction: '东北' },
      ],
    })
    expect(wealth?.relationHint).toBe('生门')
    expect(wealth?.palacePosition).toBe(8)
    expect(wealth?.note).toContain('财运议题')
  })

  it('maps fortune to 开门 like career', () => {
    const result = suggestUsefulGodPalace({
      category: 'fortune',
      palaces: [
        { position: 4, door: '杜门', direction: '东南' },
        { position: 6, door: '开门', direction: '西北' },
      ],
    })
    expect(result?.relationHint).toBe('开门')
    expect(result?.note).toContain('综合议题')
  })

  it('maps relationship to 休门 like family', () => {
    const result = suggestUsefulGodPalace({
      category: 'relationship',
      palaces: [
        { position: 1, door: '休门', direction: '北' },
        { position: 8, door: '生门', direction: '东北' },
      ],
    })
    expect(result).toEqual({
      method: 'qimen-useful-god-v1',
      relationHint: '休门',
      palacePosition: 1,
      direction: '北',
      note: '关系议题优先观察休门所在宫位',
    })
  })
})
