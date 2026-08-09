import { describe, expect, it } from 'vitest'

import {
  buildEarthPlate,
  buildHeavenPlate,
  flyDeities,
  flyDoors,
  flyStars,
  getDutyDoorByXunShou,
  getZhiShiPalace,
  YANG_FLY_PATH,
} from './palaceFly'

describe('qimen palaceFly earth plate', () => {
  it('places 戊 at bureau palace for yang escape and follows yang path', () => {
    const earth = buildEarthPlate(1, 'yang')
    expect(earth[1]).toBe('戊')
    expect(earth[8]).toBe('己')
    expect(earth[3]).toBe('庚')
    expect(earth[4]).toBe('辛')
    expect(earth[9]).toBe('壬')
    expect(earth[2]).toBe('癸')
    expect(earth[7]).toBe('丁')
    expect(earth[6]).toBe('丙')
    expect(earth[5]).toBe('乙')
  })

  it('places 戊 at bureau palace for yin escape and flies reverse', () => {
    const earth = buildEarthPlate(9, 'yin')
    expect(earth[9]).toBe('戊')
    expect(earth[4]).toBe('己')
    expect(earth[3]).toBe('庚')
  })

  it('covers all nine qiyi exactly once', () => {
    const earth = buildEarthPlate(4, 'yang')
    const stems = Object.values(earth)
    expect(stems).toHaveLength(9)
    expect(new Set(stems).size).toBe(9)
    expect(stems.sort().join('')).toBe(['乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'].sort().join(''))
  })
})

describe('qimen palaceFly heaven / stars / doors', () => {
  it('maps duty door from xun shou (not raw hour-branch toy table)', () => {
    expect(getDutyDoorByXunShou('甲子')).toBe('休门')
    expect(getDutyDoorByXunShou('甲戌')).toBe('死门')
    expect(getDutyDoorByXunShou('甲申')).toBe('伤门')
    expect(getDutyDoorByXunShou('甲午')).toBe('杜门')
    expect(getDutyDoorByXunShou('甲辰')).toBe('开门')
    expect(getDutyDoorByXunShou('甲寅')).toBe('惊门')
  })

  it('rotates heaven plate so xun-shou stem moves to hour-stem palace', () => {
    const earth = buildEarthPlate(1, 'yang')
    // 甲子旬戊在一宫；时干戊 → 时干宫=1，天盘应与地盘相同
    const same = buildHeavenPlate(earth, '甲子', '戊')
    expect(same).toEqual(earth)

    // 时干己在八宫：天盘把原一宫的戊转到八宫
    const rotated = buildHeavenPlate(earth, '甲子', '己')
    expect(rotated[8]).toBe('戊')
    expect(rotated[3]).toBe('己')
  })

  it('puts duty chief star on hour-stem palace', () => {
    const earth = buildEarthPlate(1, 'yang')
    const stars = flyStars(earth, '甲子', '己', '天蓬', 'yang')
    expect(stars[8]).toBe('天蓬')
  })

  it('puts duty door on zhi-shi palace counted from xun branch to hour branch', () => {
    // 甲子旬，子时：步数为 0，值使落值符原宫（戊宫=1）
    expect(getZhiShiPalace(1, '子', '子', 'yang')).toBe(1)
    // 甲子旬，丑时：顺飞 1 步 → 8 宫
    expect(getZhiShiPalace(1, '子', '丑', 'yang')).toBe(8)
    expect(getZhiShiPalace(1, ' 子 ', ' 丑 ', 'yang')).toBe(8)
    expect(() => getZhiShiPalace(1, '  ', '丑', 'yang')).toThrow(/Invalid branch/)

    const doors = flyDoors(1, '子', '丑', '休门', 'yang')
    expect(doors[8]).toBe('休门')
  })

  it('starts eight deities at hour-stem palace and leaves center empty', () => {
    const deities = flyDeities(8, 'yang')
    expect(deities[8]).toBe('值符')
    expect(deities[5]).toBe('')
    expect(YANG_FLY_PATH).toEqual([1, 8, 3, 4, 9, 2, 7, 6, 5])
  })

  it('rejects blank xunShou/hour shells in composePalaceContents', async () => {
    const { composePalaceContents, flyStars, flyDoors, buildEarthPlate } = await import('./palaceFly')
    expect(() =>
      composePalaceContents({
        bureauNumber: 1,
        escapeType: 'yang',
        xunShou: '   ',
        hourStem: '戊',
        hourBranch: '午',
        dutyChief: '天蓬',
      }),
    ).toThrow(/Invalid qimen fly inputs/)
    expect(() =>
      composePalaceContents({
        bureauNumber: 1,
        escapeType: 'yang',
        xunShou: '甲子',
        hourStem: '  ',
        hourBranch: '午',
        dutyChief: '天蓬',
      }),
    ).toThrow(/Invalid qimen fly inputs/)
    expect(getDutyDoorByXunShou(' 甲子 ')).toBe('休门')

    const earth = buildEarthPlate(1, 'yang')
    expect(() => flyStars(earth, '甲子', '戊', '  ', 'yang')).toThrow(/Invalid duty chief/)
    expect(() => flyDoors(1, '子', '丑', '  ', 'yang')).toThrow(/Invalid duty door/)
    expect(flyDoors(1, '子', '丑', ' 休门 ', 'yang')[8]).toBe('休门')
  })
})
