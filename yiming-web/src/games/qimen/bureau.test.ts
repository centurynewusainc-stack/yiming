import { describe, expect, it } from 'vitest'

import {
  getBureauNumber,
  getDutyChiefByDayGanZhi,
  getDutyDoorByDayGanZhi,
  getDutyDoorByHourBranch,
  getXunShou,
} from './bureau'

describe('qimen bureau', () => {
  it('resolves xun shou for day pillars', () => {
    expect(getXunShou('甲子')).toBe('甲子')
    expect(getXunShou('乙丑')).toBe('甲子')
    expect(getXunShou('甲戌')).toBe('甲戌')
    expect(getXunShou('癸亥')).toBe('甲寅')
    expect(getXunShou(' 乙丑 ')).toBe('甲子')
    expect(() => getXunShou('   ')).toThrow(/Invalid day ganZhi/)
  })

  it('maps duty chief from xun shou', () => {
    expect(getDutyChiefByDayGanZhi('甲子')).toBe('天蓬')
    expect(getDutyChiefByDayGanZhi('甲戌')).toBe('天芮')
    expect(getDutyChiefByDayGanZhi('甲申')).toBe('天冲')
  })

  it('maps duty door from day xun shou', () => {
    expect(getDutyDoorByDayGanZhi('甲子')).toBe('休门')
    expect(getDutyDoorByDayGanZhi('乙丑')).toBe('休门')
    expect(getDutyDoorByDayGanZhi('甲戌')).toBe('死门')
  })

  it('keeps legacy hour-branch door helper for compatibility', () => {
    expect(getDutyDoorByHourBranch('子')).toBe('休门')
    expect(getDutyDoorByHourBranch('午')).toBe('惊门')
    expect(getDutyDoorByHourBranch(' 午 ')).toBe('惊门')
    expect(() => getDutyDoorByHourBranch('  ')).toThrow(/Invalid hour branch/)
  })

  it('picks yang bureau after dongzhi and yin bureau after xiazhi', () => {
    const yang = getBureauNumber(new Date(2024, 11, 25, 12, 0, 0), 'yang', '甲子')
    expect([1, 7, 4]).toContain(yang)

    const yin = getBureauNumber(new Date(2024, 6, 10, 12, 0, 0), 'yin', '甲子')
    expect([9, 3, 6, 8, 2, 5, 7, 1, 4]).toContain(yin)
  })
})
