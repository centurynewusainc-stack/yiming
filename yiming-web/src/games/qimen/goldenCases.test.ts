import { describe, expect, it } from 'vitest'

import { generateQiMenChart } from './logic'
import { buildEarthPlate, getDutyDoorByXunShou } from './palaceFly'

/**
 * 固定时刻黄金用例：锁定「盘要对」的不变量。
 * 不依赖真太阳时；以公历钟表时 + 晚子时政策为准。
 */
describe('qimen golden cases', () => {
  it('2024-12-25 12:00 — 冬至后阳遁，地盘戊起局数宫，值使由旬首定', () => {
    const chart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0))

    expect(chart.escapeType).toBe('yang')
    expect(chart.meta?.palaceEngine).toBe('zhuanpan-fly-v1')
    expect(chart.xunShou).toBeTruthy()
    expect(getDutyDoorByXunShou(chart.xunShou!)).toBe(chart.dutyDoor)

    const earth = buildEarthPlate(chart.bureauNumber, 'yang')
    expect(earth[chart.bureauNumber]).toBe('戊')
    expect(chart.palaces.find((p) => p.position === chart.bureauNumber)?.earthStem).toBe('戊')

    const zhiFu = chart.palaces.find((p) => p.position === chart.zhiFuPalace)
    expect(zhiFu?.star).toBe(chart.dutyChief)

    const zhiShi = chart.palaces.find((p) => p.position === chart.zhiShiPalace)
    expect(zhiShi?.door).toBe(chart.dutyDoor)
  })

  it('2024-07-10 12:00 — 夏至后阴遁，地盘仍戊起局数宫', () => {
    const chart = generateQiMenChart(new Date(2024, 6, 10, 12, 0, 0))

    expect(chart.escapeType).toBe('yin')
    const earth = buildEarthPlate(chart.bureauNumber, 'yin')
    expect(earth[chart.bureauNumber]).toBe('戊')
    expect(chart.palaces.find((p) => p.position === chart.bureauNumber)?.earthStem).toBe('戊')
  })

  it('2024-02-04 23:30 — 晚子时换日，时干支与八字政策一致且盘可生成', () => {
    const chart = generateQiMenChart(new Date(2024, 1, 4, 23, 30, 0))

    expect(chart.day).toBe('己亥')
    expect(chart.hour).toMatch(/子$/)
    expect(chart.meta?.dayBoundary).toBe('late-zi-23')
    expect(chart.meta?.palaceEngine).toBe('zhuanpan-fly-v1')
    expect(chart.palaces).toHaveLength(9)
  })

  it('2024-02-05 00:30 — 早子时日柱保持己亥', () => {
    const chart = generateQiMenChart(new Date(2024, 1, 5, 0, 30, 0))

    expect(chart.day).toBe('己亥')
    expect(chart.hour).toMatch(/子$/)
    expect(chart.palaces).toHaveLength(9)
  })

  it('2024-02-04 立春前后 — 日柱同为戊戌，年柱随立春切换', () => {
    const before = generateQiMenChart(new Date(2024, 1, 4, 10, 0, 0))
    const after = generateQiMenChart(new Date(2024, 1, 4, 17, 0, 0))

    expect(before.day).toBe('戊戌')
    expect(after.day).toBe('戊戌')
    expect(before.year).toBe('癸卯')
    expect(after.year).toBe('甲辰')
    expect(before.palaces).toHaveLength(9)
    expect(after.palaces).toHaveLength(9)
  })
})
