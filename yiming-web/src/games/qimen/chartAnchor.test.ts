import { describe, expect, it } from 'vitest'

import { hasValidQimenChartSignal } from './chartAnchor'

describe('hasValidQimenChartSignal', () => {
  it('returns false for empty shells', () => {
    expect(hasValidQimenChartSignal({})).toBe(false)
    expect(hasValidQimenChartSignal({ question: 'test' })).toBe(false)
    expect(hasValidQimenChartSignal({ usefulGod: {} })).toBe(false)
    expect(hasValidQimenChartSignal({ palaces: [{}] })).toBe(false)
    expect(hasValidQimenChartSignal({ escapeType: 'yang', bureauNumber: 0 })).toBe(false)
    expect(hasValidQimenChartSignal({ dutyDoor: '—', dutyChief: '·', xunShou: '（）' })).toBe(false)
    expect(hasValidQimenChartSignal({ year: '—', month: '·', day: '（）', hour: '—' })).toBe(false)
  })

  it('returns true when any core chart signal is present', () => {
    expect(hasValidQimenChartSignal({ escapeType: 'yang', bureauNumber: 3 })).toBe(true)
    expect(hasValidQimenChartSignal({ palaces: [{ position: 1 }] })).toBe(true)
    expect(hasValidQimenChartSignal({ usefulGod: { relationHint: '开门', palacePosition: 6, direction: '西北' } })).toBe(
      true,
    )
    expect(hasValidQimenChartSignal({ dutyDoor: '开门' })).toBe(true)
    expect(hasValidQimenChartSignal({ year: '甲子', month: '丙寅', day: '戊辰', hour: '庚午' })).toBe(true)
  })
})
