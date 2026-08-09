import { describe, expect, it } from 'vitest'

import { deriveTenGodsForPillars, hasValidTenGodsSignal, readMonthTenGod, tenGodBetween } from './tenGods'

describe('tenGods deterministic derivation', () => {
  it('maps day-master relationships for 甲', () => {
    expect(tenGodBetween('甲', '甲')).toBe('比肩')
    expect(tenGodBetween('甲', '乙')).toBe('劫财')
    expect(tenGodBetween('甲', '丙')).toBe('食神')
    expect(tenGodBetween('甲', '丁')).toBe('伤官')
    expect(tenGodBetween('甲', '戊')).toBe('偏财')
    expect(tenGodBetween('甲', '己')).toBe('正财')
    expect(tenGodBetween('甲', '庚')).toBe('七杀')
    expect(tenGodBetween('甲', '辛')).toBe('正官')
    expect(tenGodBetween('甲', '壬')).toBe('偏印')
    expect(tenGodBetween('甲', '癸')).toBe('正印')
  })

  it('rejects punctuation-only stem shells', () => {
    expect(() => tenGodBetween('—', '甲')).toThrow(/Invalid stem pair/)
    expect(() => tenGodBetween('甲', '·')).toThrow(/Invalid stem pair/)
  })

  it('derives visible stem ten gods from four pillars', () => {
    const result = deriveTenGodsForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '乙', branch: '卯' },
      day: { stem: '丙', branch: '午' },
      hour: { stem: '丁', branch: '酉' },
    })

    expect(result.dayMaster).toBe('丙')
    expect(result.byPillar).toEqual({
      year: '偏印',
      month: '正印',
      day: '比肩',
      hour: '劫财',
    })
    expect(result.summary).toContain('正印')
  })

  it('rejects blank tenGods shells for program signals', () => {
    for (const tenGods of [
      {},
      [],
      { summary: [] },
      { byPillar: {} },
      { byPillar: { month: '   ' } },
      { byPillar: { month: '—' } },
      { summary: ['·'] },
    ] as const) {
      expect(hasValidTenGodsSignal(tenGods)).toBe(false)
      expect(readMonthTenGod(tenGods)).toBeNull()
    }
    expect(hasValidTenGodsSignal({ byPillar: { month: '正官' }, summary: [] })).toBe(true)
    expect(readMonthTenGod({ byPillar: { month: '  正官  ' }, summary: [] })).toBe('正官')
  })
})
