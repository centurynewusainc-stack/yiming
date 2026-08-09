import { describe, expect, it } from 'vitest'

import { hasValidDayMasterSignal, readDayMasterStem } from './dayMasterStem'

describe('dayMasterStem validation', () => {
  it('rejects blank dayMaster shells for program signals', () => {
    for (const dayMaster of [null, undefined, '', '   ', '\n\t', '—', '·']) {
      expect(hasValidDayMasterSignal(dayMaster)).toBe(false)
      expect(readDayMasterStem(dayMaster)).toBeNull()
    }
  })

  it('accepts trimmed day master stems', () => {
    expect(readDayMasterStem('  甲  ')).toBe('甲')
    expect(hasValidDayMasterSignal('甲')).toBe(true)
  })
})
