import { describe, expect, it } from 'vitest'

import {
  findQimenDoorPressure,
  findQimenFanYinPalace,
  findQimenFuYinPalace,
  findQimenHourKongWang,
  findQimenJiXing,
  findQimenRuMu,
  findQimenStarPressure,
  formatQimenFanYinLabel,
  formatQimenPalaceLabel,
  toQimenPalaceLites,
} from './yinYangPattern'

describe('qimen yinYangPattern', () => {
  it('strips punctuation-only palace field shells when mapping lite records', () => {
    expect(
      toQimenPalaceLites([
        {
          position: 4,
          name: '—',
          heavenStem: '·',
          earthStem: '庚',
          door: '（）',
          star: '天英',
          isCenter: false,
        },
      ]),
    ).toEqual([
      {
        position: 4,
        name: undefined,
        heavenStem: undefined,
        earthStem: '庚',
        door: undefined,
        star: '天英',
        isCenter: false,
      },
    ])
  })

  it('detects fu yin when heaven and earth stems match in the same palace', () => {
    const fuYin = findQimenFuYinPalace([
      { position: 4, name: '巽', heavenStem: '庚', earthStem: '庚', isCenter: false },
      { position: 5, name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
    ])
    expect(fuYin?.name).toBe('巽')
  })

  it('does not treat blank stem or palace-anchor shells as fu yin', () => {
    expect(
      findQimenFuYinPalace([{ heavenStem: '庚', earthStem: '庚', isCenter: false }]),
    ).toBeUndefined()
    expect(
      findQimenFuYinPalace([{ name: '巽', heavenStem: '  ', earthStem: '  ', isCenter: false }]),
    ).toBeUndefined()
    expect(
      findQimenFuYinPalace([{ position: 4, heavenStem: '庚', earthStem: '辛', isCenter: false }]),
    ).toBeUndefined()
  })

  it('detects fan yin when earth stem flies to the opposite palace heaven plate', () => {
    const fanYin = findQimenFanYinPalace([
      { position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false },
      { position: 9, name: '离', heavenStem: '甲', earthStem: '庚', isCenter: false },
      { position: 5, name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
    ])
    expect(fanYin?.earthPalace.name).toBe('坎')
    expect(fanYin?.heavenPalace.name).toBe('离')
  })

  it('does not treat blank stem shells as fan yin', () => {
    expect(
      findQimenFanYinPalace([
        { position: 1, name: '坎', heavenStem: '丙', earthStem: '   ', isCenter: false },
        { position: 9, name: '离', heavenStem: '   ', earthStem: '庚', isCenter: false },
      ]),
    ).toBeUndefined()
    expect(
      findQimenFanYinPalace([
        { position: 1, name: '坎', heavenStem: '丙', earthStem: '', isCenter: false },
        { position: 9, name: '离', heavenStem: '', earthStem: '庚', isCenter: false },
      ]),
    ).toBeUndefined()
  })

  it('formats palace labels with trim and skips blank shells', () => {
    expect(formatQimenPalaceLabel({ name: ' 坤 ', position: 2 })).toBe('坤')
    expect(formatQimenPalaceLabel({ name: '   ', position: 2 })).toBe('2宫')
    expect(formatQimenPalaceLabel({ name: '—', position: 2 })).toBe('2宫')
    expect(formatQimenPalaceLabel({ name: '·' })).toBeNull()
    expect(formatQimenPalaceLabel({ name: '   ' })).toBeNull()
    expect(formatQimenPalaceLabel({ position: 0 })).toBeNull()
  })

  it('formats fan yin labels with trimmed stems and skips blank shells', () => {
    expect(
      formatQimenFanYinLabel({
        earthPalace: { position: 1, name: ' 坎 ', earthStem: ' 甲 ' },
        heavenPalace: { position: 9, name: ' 离 ', heavenStem: '甲' },
      }),
    ).toBe('坎地盘甲见离天盘')
    expect(
      formatQimenFanYinLabel({
        earthPalace: { position: 1, name: '坎', earthStem: '   ' },
        heavenPalace: { position: 9, name: '离', heavenStem: '甲' },
      }),
    ).toBeNull()
  })

  it('detects door pressure when door element overcomes palace element', () => {
    // 开门金 vs 坎水：金生水，不克；景门火 vs 离火：同气，不克
    const noPressure = findQimenDoorPressure(
      [
        { position: 1, name: '坎', door: '开门', isCenter: false },
        { position: 9, name: '离', door: '景门', isCenter: false },
      ],
      { dutyDoor: '开门', zhiShiPalace: 1 },
    )
    expect(noPressure).toBeUndefined()
    // 伤门木克坤土
    expect(
      findQimenDoorPressure([{ position: 2, name: '坤', door: '伤门', isCenter: false }])?.door,
    ).toBe('伤门')
  })

  it('prefers zhi-shi palace when ranking door pressure', () => {
    const pressure = findQimenDoorPressure(
      [
        { position: 2, name: '坤', door: '伤门', isCenter: false },
        { position: 8, name: '艮', door: '杜门', isCenter: false },
      ],
      { zhiShiPalace: 8, dutyDoor: '杜门' },
    )
    // 杜门木克艮土
    expect(pressure?.palace.position).toBe(8)
    expect(pressure?.door).toBe('杜门')
  })

  it('detects star pressure when star element overcomes palace element', () => {
    // 天心金 vs 乾金：同气，不克
    expect(
      findQimenStarPressure([{ position: 6, name: '乾', star: '天心', isCenter: false }]),
    ).toBeUndefined()
    // 天英火克乾金
    expect(
      findQimenStarPressure([{ position: 6, name: '乾', star: '天英', isCenter: false }])?.star,
    ).toBe('天英')
  })

  it('prefers zhi-fu palace when ranking star pressure', () => {
    const pressure = findQimenStarPressure(
      [
        { position: 9, name: '离', star: '天蓬', isCenter: false },
        { position: 6, name: '乾', star: '天英', isCenter: false },
      ],
      { zhiFuPalace: 6, dutyChief: '天英' },
    )
    // 天英火克乾金；天蓬水克离火也会压，但值符宫优先
    expect(pressure?.palace.position).toBe(6)
    expect(pressure?.star).toBe('天英')
  })

  it('detects hour kong wang when hour branch falls in day xun emptiness', () => {
    expect(findQimenHourKongWang({ xunShou: '甲子', hourGanZhi: '甲戌' })?.hourBranch).toBe('戌')
    expect(findQimenHourKongWang({ xunShou: '甲子', hourGanZhi: '甲子' })).toBeUndefined()
    expect(findQimenHourKongWang({ xunShou: ' 甲子 ', hourGanZhi: ' 甲戌 ' })?.hourBranch).toBe('戌')
    expect(findQimenHourKongWang({ xunShou: '甲子', hourGanZhi: '   ' })).toBeUndefined()
    expect(findQimenHourKongWang({ xunShou: '—', hourGanZhi: '甲戌' })).toBeUndefined()
    expect(findQimenHourKongWang({ xunShou: '甲子', hourGanZhi: '——' })).toBeUndefined()
  })

  it('ignores punctuation-only duty door/star shells when ranking pressure', () => {
    expect(
      findQimenDoorPressure([{ position: 2, name: '坤', door: '伤门', isCenter: false }], {
        dutyDoor: '—',
      })?.door,
    ).toBe('伤门')
    expect(
      findQimenStarPressure([{ position: 6, name: '乾', star: '天英', isCenter: false }], {
        dutyChief: '·',
      })?.star,
    ).toBe('天英')
  })

  it('detects ji xing when heaven stem lands on its 击刑 palace', () => {
    // 休门水/天英火 vs 震木：避免门迫星迫抢检
    expect(
      findQimenJiXing([
        { position: 3, name: '震', heavenStem: '戊', earthStem: '甲', door: '休门', star: '天英', isCenter: false },
      ])?.stem,
    ).toBe('戊')
    expect(
      findQimenJiXing([
        { position: 1, name: '坎', heavenStem: '戊', earthStem: '甲', door: '休门', star: '天英', isCenter: false },
      ]),
    ).toBeUndefined()
  })

  it('prefers useful-god palace when ranking ji xing', () => {
    const hit = findQimenJiXing(
      [
        { position: 2, name: '坤', heavenStem: '己', earthStem: '乙', door: '休门', star: '天英', isCenter: false },
        { position: 3, name: '震', heavenStem: '戊', earthStem: '甲', door: '休门', star: '天英', isCenter: false },
      ],
      { usefulGodPalace: 3 },
    )
    expect(hit?.palace.position).toBe(3)
    expect(hit?.stem).toBe('戊')
  })

  it('detects ru mu when heaven stem lands on its 入墓 palace', () => {
    // 甲入坤；休门水/天英火 vs 坤土：避免门迫星迫；甲不在击刑表
    expect(
      findQimenRuMu([
        { position: 2, name: '坤', heavenStem: '甲', earthStem: '丙', door: '休门', star: '天英', isCenter: false },
      ])?.stem,
    ).toBe('甲')
    expect(
      findQimenRuMu([
        { position: 3, name: '震', heavenStem: '甲', earthStem: '丙', door: '休门', star: '天英', isCenter: false },
      ]),
    ).toBeUndefined()
  })

  it('prefers useful-god palace when ranking ru mu', () => {
    const hit = findQimenRuMu(
      [
        { position: 6, name: '乾', heavenStem: '丙', earthStem: '乙', door: '休门', star: '天英', isCenter: false },
        { position: 2, name: '坤', heavenStem: '甲', earthStem: '丙', door: '休门', star: '天英', isCenter: false },
      ],
      { usefulGodPalace: 2 },
    )
    expect(hit?.palace.position).toBe(2)
    expect(hit?.stem).toBe('甲')
  })
})
