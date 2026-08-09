import { describe, expect, it } from 'vitest'

import { generateQiMenChart } from './logic'
import { buildEarthPlate } from './palaceFly'

describe('generateQiMenChart palace fly integration', () => {
  it('uses zhuanpan fly engine and coherent earth stems for yang bureau', () => {
    // 2024-12-25 午时附近：冬至后阳遁
    const chart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0))
    expect(chart.meta?.palaceEngine).toBe('zhuanpan-fly-v1')
    expect(chart.escapeType).toBe('yang')
    expect(chart.xunShou).toBeTruthy()
    expect(chart.zhiFuPalace).toBeGreaterThanOrEqual(1)
    expect(chart.zhiShiPalace).toBeGreaterThanOrEqual(1)

    const earthFromModule = buildEarthPlate(chart.bureauNumber, chart.escapeType)
    for (const palace of chart.palaces) {
      expect(palace.earthStem).toBe(earthFromModule[palace.position])
    }

    const dutyStarPalace = chart.palaces.find((palace) => palace.star === chart.dutyChief)
    expect(dutyStarPalace?.position).toBe(chart.zhiFuPalace)

    const dutyDoorPalace = chart.palaces.find((palace) => palace.door === chart.dutyDoor)
    expect(dutyDoorPalace?.position).toBe(chart.zhiShiPalace)
  })
})
