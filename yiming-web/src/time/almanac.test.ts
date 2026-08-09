import { describe, expect, it } from 'vitest'
import { buildDailyAlmanac } from './almanac'

describe('buildDailyAlmanac', () => {
  it('builds deterministic calendar facts without inventing a personal fortune', () => {
    const result = buildDailyAlmanac(new Date(2026, 7, 6, 12, 0, 0))
    expect(result.solarLabel).toContain('2026')
    expect(result.lunarLabel).toMatch(/^农历/)
    expect(result.ganZhiDay).toMatch(/日$/)
    expect(result.suitable.length).toBeGreaterThan(0)
    expect(result.avoid.length).toBeGreaterThan(0)
    expect(result.clash).toBeTruthy()
    expect(result.shaDirection).toBeTruthy()
  })
})
