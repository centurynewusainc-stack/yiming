import { describe, expect, it } from 'vitest'

import { getNaYin, deriveNaYinForPillars, hasValidNaYinSignal, readDayNaYin } from './naYin'

describe('naYin', () => {
  it('maps classic 纳音 pairs', () => {
    expect(getNaYin('甲子')).toBe('海中金')
    expect(getNaYin('乙丑')).toBe('海中金')
    expect(getNaYin('丙寅')).toBe('炉中火')
    expect(getNaYin('己亥')).toBe('平地木')
  })

  it('derives na yin for four pillars', () => {
    const result = deriveNaYinForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '丙', branch: '寅' },
      day: { stem: '戊', branch: '午' },
      hour: { stem: '庚', branch: '申' },
    })

    expect(result.byPillar.year).toBe('海中金')
    expect(result.byPillar.month).toBe('炉中火')
  })

  it('rejects blank naYin shells for program signals', () => {
    for (const naYin of [
      {},
      { byPillar: {} },
      { byPillar: { day: '' } },
      { byPillar: { day: '   ' } },
      { byPillar: { day: '—' } },
      { byPillar: { year: '', month: '', day: '', hour: '' } },
    ]) {
      expect(hasValidNaYinSignal(naYin)).toBe(false)
      expect(readDayNaYin(naYin)).toBeNull()
    }

    expect(hasValidNaYinSignal({ byPillar: { day: '天河水' } })).toBe(true)
    expect(readDayNaYin({ byPillar: { day: '天河水' } })).toBe('天河水')
  })

  it('skips blank pillar shells when deriving na yin', () => {
    const result = deriveNaYinForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '  ', branch: '寅' },
      day: { stem: '戊', branch: '午' },
      hour: { stem: '庚', branch: '申' },
    })
    expect(result.byPillar.year).toBe('海中金')
    expect(result.byPillar.month).toBe('')
    expect(result.byPillar.day).toBe('天上火')
    expect(getNaYin(' 甲子 ')).toBe('海中金')
  })

  it('skips punctuation-only pillar shells when deriving na yin', () => {
    const result = deriveNaYinForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '—', branch: '寅' },
      day: { stem: '戊', branch: '·' },
      hour: { stem: '庚', branch: '申' },
    })
    expect(result.byPillar.year).toBe('海中金')
    expect(result.byPillar.month).toBe('')
    expect(result.byPillar.day).toBe('')
    expect(result.byPillar.hour).toBe('石榴木')
  })

  it('rejects punctuation-only ganZhi shells', () => {
    expect(() => getNaYin('——')).toThrow(/Unknown ganZhi/)
    expect(() => getNaYin('—')).toThrow(/Unknown ganZhi/)
  })
})
