import { describe, expect, it } from 'vitest'

import {
  hasValidQimenDutyAnchorSignal,
  hasValidQimenDutyChiefSignal,
  hasValidQimenDutyDoorSignal,
  hasValidQimenPalacePosition,
  readQimenDutyChief,
  readQimenDutyDoor,
  readQimenZhiFuPalace,
  readQimenZhiShiPalace,
} from './dutyAnchor'

describe('qimen duty door/chief anchor validators', () => {
  it('rejects blank dutyDoor shells for program signals', () => {
    for (const dutyDoor of ['', '   ', '—', '·', null, undefined, 0]) {
      expect(hasValidQimenDutyDoorSignal(dutyDoor)).toBe(false)
      expect(readQimenDutyDoor(dutyDoor)).toBeNull()
    }
    expect(hasValidQimenDutyDoorSignal('开门')).toBe(true)
    expect(readQimenDutyDoor('  休门  ')).toBe('休门')
  })

  it('rejects blank dutyChief shells for program signals', () => {
    for (const dutyChief of ['', '   ', '—', '·', null, undefined, 0]) {
      expect(hasValidQimenDutyChiefSignal(dutyChief)).toBe(false)
      expect(readQimenDutyChief(dutyChief)).toBeNull()
    }
    expect(hasValidQimenDutyChiefSignal('天辅')).toBe(true)
    expect(readQimenDutyChief('  天英  ')).toBe('天英')
  })

  it('rejects invalid palace positions for落宫 signals', () => {
    for (const position of [0, 10, 1.5, NaN, null, undefined, '1']) {
      expect(hasValidQimenPalacePosition(position)).toBe(false)
      expect(readQimenZhiShiPalace(position)).toBeNull()
      expect(readQimenZhiFuPalace(position)).toBeNull()
    }
    expect(readQimenZhiShiPalace(1)).toBe(1)
    expect(readQimenZhiFuPalace(9)).toBe(9)
  })

  it('treats duty anchor as any valid door/chief/usefulGod signal', () => {
    expect(hasValidQimenDutyAnchorSignal({ dutyDoor: '   ', dutyChief: '', usefulGod: undefined })).toBe(false)
    expect(hasValidQimenDutyAnchorSignal({ dutyDoor: '—', dutyChief: '·' })).toBe(false)
    expect(hasValidQimenDutyAnchorSignal({ dutyDoor: '开门' })).toBe(true)
    expect(hasValidQimenDutyAnchorSignal({ dutyChief: '天辅' })).toBe(true)
    expect(
      hasValidQimenDutyAnchorSignal({
        usefulGod: { relationHint: '生门', palacePosition: 8, direction: '东北' },
      }),
    ).toBe(true)
  })
})
