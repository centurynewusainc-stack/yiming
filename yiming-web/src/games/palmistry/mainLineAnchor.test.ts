import { describe, expect, it } from 'vitest'

import { hasValidPalmistryChartSignal, hasValidPalmistryLineSignal, readPalmistryLineText } from './mainLineAnchor'

describe('palmistry mainLineAnchor', () => {
  it('rejects blank line shells', () => {
    expect(readPalmistryLineText('')).toBeNull()
    expect(readPalmistryLineText('   ')).toBeNull()
    expect(readPalmistryLineText('—')).toBeNull()
    expect(readPalmistryLineText('·')).toBeNull()
    expect(hasValidPalmistryLineSignal(null)).toBe(false)
    expect(hasValidPalmistryLineSignal(undefined)).toBe(false)
  })

  it('accepts trimmed non-empty line text', () => {
    expect(readPalmistryLineText('  承压节奏需观察  ')).toBe('承压节奏需观察')
    expect(hasValidPalmistryLineSignal('主线尚稳')).toBe(true)
  })

  it('rejects blank palmistry chart shells for knowledge gates', () => {
    expect(
      hasValidPalmistryChartSignal({
        lineSummary: '   ',
        lifeLine: '',
        headLine: '—',
        heartLine: '·',
      }),
    ).toBe(false)
    expect(hasValidPalmistryChartSignal({ lifeLine: '主线尚稳' })).toBe(true)
  })
})
