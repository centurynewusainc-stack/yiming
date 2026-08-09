import { describe, expect, it } from 'vitest'

import { buildQimenKeyPoints, type QiMenChartData } from './logic'

const baseChart = {
  id: 'qimen-test',
  timestamp: 0,
  dateTime: new Date(2024, 11, 25, 12, 0, 0),
  year: '甲辰',
  month: '丙子',
  day: '戊午',
  hour: '戊午',
  escapeType: 'yang' as const,
  bureauNumber: 1,
  dutyChief: '天蓬',
  dutyDoor: '休门',
  xunShou: '甲子',
  zhiFuPalace: 1,
  zhiShiPalace: 1,
  palaces: [
    {
      position: 5,
      name: '中',
      direction: '中',
      earthStem: '戊',
      heavenStem: '戊',
      star: '天禽',
      door: '中门',
      deity: '值符',
      isCenter: true,
    },
  ],
  keyPoints: [],
}

describe('buildQimenKeyPoints', () => {
  it('skips blank duty/xunShou/center shells', () => {
    const points = buildQimenKeyPoints({
      ...baseChart,
      dutyChief: '   ',
      dutyDoor: '',
      xunShou: '  ',
      palaces: [
        {
          ...baseChart.palaces[0],
          star: '  ',
          door: '',
        },
      ],
    } as QiMenChartData)

    expect(points.some((point) => point.startsWith('值符为') || point.startsWith('值使为'))).toBe(
      false,
    )
    expect(points.some((point) => point.includes('旬首'))).toBe(false)
    expect(points.some((point) => point.includes('中宫'))).toBe(false)
  })

  it('keeps valid duty and center points', () => {
    const points = buildQimenKeyPoints(baseChart as QiMenChartData)
    expect(points).toEqual(
      expect.arrayContaining([
        '值符为天蓬，值使为休门',
        '旬首甲子',
        '中宫天禽中门，主事宜谨慎',
      ]),
    )
  })
})
