import { describe, expect, it } from 'vitest'
import type { KlineData } from '../logic'
import { prepareKlineData } from './klineChartModel'

describe('prepareKlineData', () => {
  it('为涨跌和平盘生成稳定的蜡烛区间', () => {
    const rows = [
      { age: 10, open: 40, close: 60, high: 70, low: 30 },
      { age: 11, open: 55, close: 55, high: 58, low: 52 },
    ] as KlineData[]
    expect(prepareKlineData(rows)).toEqual([
      expect.objectContaining({ range: [40, 60], direction: 'rising' }),
      expect.objectContaining({ range: [55, 55], direction: 'flat' }),
    ])
  })
})
