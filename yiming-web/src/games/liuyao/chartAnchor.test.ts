import { describe, expect, it } from 'vitest'

import { hasValidLiuyaoChartSignal } from './chartAnchor'

describe('hasValidLiuyaoChartSignal', () => {
  it('returns false for empty shells', () => {
    expect(hasValidLiuyaoChartSignal({})).toBe(false)
    expect(hasValidLiuyaoChartSignal({ question: 'test' })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ useGod: {} })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ useGod: { relation: '   ', yaoPositions: [6] } })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ sixRelations: ['—', '·'], sixSpirits: ['（）'] })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ originalHexagram: { name: '—' } })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ yingQi: { primaryWindow: '—', reasons: ['·'] } })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ sixRelations: [], movingLines: [] })).toBe(false)
    expect(hasValidLiuyaoChartSignal({ changedRelations: [{}] })).toBe(false)
  })

  it('returns true when any core chart signal is present', () => {
    expect(hasValidLiuyaoChartSignal({ useGod: { relation: '应爻', yaoPositions: [6] } })).toBe(true)
    expect(hasValidLiuyaoChartSignal({ sixRelations: ['父母'] })).toBe(true)
    expect(hasValidLiuyaoChartSignal({ movingLines: [2] })).toBe(true)
    expect(
      hasValidLiuyaoChartSignal({
        yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['x'] },
      }),
    ).toBe(true)
    expect(hasValidLiuyaoChartSignal({ worldYao: 3, responseYao: 6 })).toBe(true)
    expect(hasValidLiuyaoChartSignal({ originalHexagram: { name: '水雷屯' } })).toBe(true)
  })
})
