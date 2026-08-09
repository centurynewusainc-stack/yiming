import { describe, expect, it } from 'vitest'

import { deriveHiddenStemsForPillars, getHiddenStems, hasValidHiddenStemsSignal } from './hiddenStems'

describe('hiddenStems validation', () => {
  it('derives hidden stems for each pillar branch', () => {
    const hiddenStems = deriveHiddenStemsForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '乙', branch: '丑' },
      day: { stem: '丙', branch: '寅' },
      hour: { stem: '丁', branch: '卯' },
    })

    expect(hiddenStems.byPillar.day).toEqual(getHiddenStems('寅'))
    expect(hasValidHiddenStemsSignal(hiddenStems)).toBe(true)
  })

  it('rejects blank hiddenStems shells for program signals', () => {
    for (const hiddenStems of [
      {},
      { byPillar: {} },
      { byPillar: { year: [], month: [], day: [], hour: [] } },
      { byPillar: { day: ['   '] } },
      { byPillar: { day: ['—', '·'] } },
    ] as const) {
      expect(hasValidHiddenStemsSignal(hiddenStems)).toBe(false)
    }
    expect(hasValidHiddenStemsSignal({ byPillar: { day: ['甲'] } })).toBe(true)
  })

  it('treats blank branch shells as empty hidden stems instead of throwing', () => {
    expect(getHiddenStems('   ')).toEqual([])
    expect(
      deriveHiddenStemsForPillars({
        year: { stem: '甲', branch: '子' },
        month: { stem: '乙', branch: '  ' },
        day: { stem: '丙', branch: '寅' },
        hour: { stem: '丁', branch: '卯' },
      }).byPillar.month,
    ).toEqual([])
  })

  it('treats punctuation-only branch shells as empty hidden stems', () => {
    expect(getHiddenStems('—')).toEqual([])
    expect(getHiddenStems('·')).toEqual([])
  })
})
