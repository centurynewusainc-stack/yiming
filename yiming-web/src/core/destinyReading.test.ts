import { describe, expect, it } from 'vitest'
import { buildDestinyReading } from './destinyReading'

describe('destiny reading model', () => {
  it('uses Einstein only as a sourced birth input and calculates one coherent chart', () => {
    const reading = buildDestinyReading(null, new Date('2026-08-07T04:00:00.000Z'))
    expect(reading.isDemo).toBe(true)
    expect(reading.birthDate).toBe('1879-03-14')
    expect(reading.chart.pillars).toMatchObject({
      year: { ganZhi: '己卯' },
      month: { ganZhi: '丁卯' },
      day: { ganZhi: '丙申' },
      hour: { ganZhi: '甲午' },
    })
    expect(reading.chart.dayMaster).toBe('丙')
  })

  it('calculates the current da-yun, annual, monthly and daily transit from the same chart', () => {
    const reading = buildDestinyReading(null, new Date('2026-08-07T04:00:00.000Z'))
    expect(reading.current.year).toBe(2026)
    expect(reading.current.daYun.ganZhi).toBe('壬子')
    expect(reading.current.liuNian.ganZhi).toBe('丙午')
    expect(reading.current.transit.yearGanZhi).toBe('丙午')
    expect(reading.windows.map((item) => item.key)).toEqual(['today', 'month', 'year'])
    expect(reading.annual.find((item) => item.year === 2026)).toMatchObject({ ganZhi: '丙午', daYunGanZhi: '壬子', tenGod: '比肩' })
  })

  it('builds career dimensions from visible and hidden ten-god counts, not biography scores', () => {
    const reading = buildDestinyReading(null, new Date('2026-08-07T04:00:00.000Z'))
    expect(reading.careerDimensions).toHaveLength(5)
    expect(reading.careerDimensions.every((item) => Number.isInteger(item.value) && item.value >= 0)).toBe(true)
    const expectedStemCount = 4 + Object.values(reading.chart.hiddenStems!.byPillar).flat().length
    expect(reading.careerDimensions.reduce((sum, item) => sum + item.value, 0)).toBe(expectedStemCount)
  })
})
