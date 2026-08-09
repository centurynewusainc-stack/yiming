import { describe, expect, it } from 'vitest'

import { calculateQiMenGanZhi } from './timeBase'
import { calculateBaziPillars } from '../bazi/engine/baziEngineAdapter'

describe('qimen/bazi shared pillar policy', () => {
  it('matches bazi late-zi day change at 23:30', () => {
    const input = { year: 2024, month: 2, day: 4, hour: 23, minute: 30 }
    const qimen = calculateQiMenGanZhi(input)
    const bazi = calculateBaziPillars(input)

    expect(qimen.day).toBe(bazi.day)
    expect(qimen.hour).toBe(bazi.hour)
    expect(qimen.day).toBe('己亥')
  })
})
