import { describe, expect, it } from 'vitest'

import { calculateQiMenGanZhi, determineEscapeType } from './timeBase'
import { calculateBaziPillars } from '../bazi/engine/baziEngineAdapter'

describe('qimen timeBase', () => {
  it('uses the same four pillars policy as bazi engine', () => {
    const input = { year: 2024, month: 2, day: 4, hour: 23, minute: 30 }
    expect(calculateQiMenGanZhi(input)).toEqual(calculateBaziPillars(input))
  })

  it('marks yang escape after dongzhi and yin escape after xiazhi around 2024', () => {
    expect(determineEscapeType(new Date(2024, 0, 10, 12, 0, 0))).toBe('yang')
    expect(determineEscapeType(new Date(2024, 6, 10, 12, 0, 0))).toBe('yin')
  })
})
