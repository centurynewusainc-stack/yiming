import { describe, expect, it } from 'vitest'

import {
  hasValidQimenBureauNumber,
  hasValidQimenBureauSignal,
  hasValidQimenEscapeType,
  readQimenBureauLabel,
  readQimenBureauNumber,
  readQimenEscapeType,
} from './bureauAnchor'

describe('qimen bureau/escape validators', () => {
  it('rejects blank or invalid escapeType shells', () => {
    for (const escapeType of ['', '   ', 'invalid', null, undefined, 0]) {
      expect(hasValidQimenEscapeType(escapeType)).toBe(false)
      expect(readQimenEscapeType(escapeType)).toBeNull()
    }
    expect(hasValidQimenEscapeType('yang')).toBe(true)
    expect(hasValidQimenEscapeType('yin')).toBe(true)
    expect(readQimenEscapeType('yang')).toBe('yang')
  })

  it('rejects invalid bureauNumber shells', () => {
    for (const bureauNumber of [0, 10, 1.5, NaN, null, undefined, '3']) {
      expect(hasValidQimenBureauNumber(bureauNumber)).toBe(false)
      expect(readQimenBureauNumber(bureauNumber)).toBeNull()
    }
    expect(readQimenBureauNumber(1)).toBe(1)
    expect(readQimenBureauNumber(9)).toBe(9)
  })

  it('requires both escapeType and bureauNumber for bureau signal', () => {
    expect(hasValidQimenBureauSignal({ escapeType: 'yang', bureauNumber: 3 })).toBe(true)
    expect(hasValidQimenBureauSignal({ escapeType: 'yang', bureauNumber: 0 })).toBe(false)
    expect(hasValidQimenBureauSignal({ escapeType: '', bureauNumber: 3 })).toBe(false)
    expect(hasValidQimenBureauSignal({ bureauNumber: 3 })).toBe(false)
    expect(hasValidQimenBureauSignal({ escapeType: 'yin' })).toBe(false)
  })

  it('formats bureau label only when both fields are valid', () => {
    expect(readQimenBureauLabel({ escapeType: 'yang', bureauNumber: 3 })).toBe('阳遁3局')
    expect(readQimenBureauLabel({ escapeType: 'yin', bureauNumber: 7 })).toBe('阴遁7局')
    expect(readQimenBureauLabel({ escapeType: 'yang', bureauNumber: 0 })).toBeNull()
    expect(readQimenBureauLabel({ escapeType: 'invalid', bureauNumber: 3 })).toBeNull()
    expect(readQimenBureauLabel({ bureauNumber: 3 })).toBeNull()
  })
})
