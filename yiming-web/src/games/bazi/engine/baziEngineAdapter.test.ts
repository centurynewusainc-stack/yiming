import { describe, expect, it } from 'vitest'

import { buildBaZiChartFromBirthInfo, calculateBaziPillars } from './baziEngineAdapter'
import { GOLDEN_BAZI_CASES } from './goldenCases'

describe('baziEngineAdapter golden pillars', () => {
  it('covers at least ten golden cases including lichun and late-zi boundaries', () => {
    expect(GOLDEN_BAZI_CASES.length).toBeGreaterThanOrEqual(10)
    expect(GOLDEN_BAZI_CASES.some((item) => item.id.includes('lichun'))).toBe(true)
    expect(GOLDEN_BAZI_CASES.some((item) => item.id.includes('late-zi'))).toBe(true)
  })

  it.each(GOLDEN_BAZI_CASES)('$id — $note', (testCase) => {
    const pillars = calculateBaziPillars({
      year: testCase.year,
      month: testCase.month,
      day: testCase.day,
      hour: testCase.hour,
      minute: testCase.minute,
    })

    expect(pillars).toEqual(testCase.pillars)
  })

  it('normalizes chart output with audit meta and rejects lunar input', () => {
    const chart = buildBaZiChartFromBirthInfo({
      name: '用户',
      gender: '男',
      birthDate: new Date(2024, 1, 4, 23, 30),
      isLunar: false,
      birthTime: 23,
    })

    expect(chart.fourPillars.day).toEqual({ stem: '己', branch: '亥' })
    expect(chart.dayMaster).toBe('己')
    expect(chart.zodiacAnimal).toBeTruthy()
    expect(chart.zodiacAnimal).not.toBe('')
    expect(chart.constellation).toMatch(/座$/)
    expect(chart.guardianBuddha).toBe('')
    expect(chart.tenGods?.byPillar.day).toBe('比肩')
    expect(chart.hiddenStems?.byPillar.day).toEqual(['壬', '甲'])
    expect(chart.twelveStages?.byPillar.month).toBeTruthy()
    expect(chart.dayMasterStrength?.method).toBe('heuristic-v1')
    expect(chart.meta).toEqual({
      engine: 'lunar-javascript',
      policy: {
        version: 'bazi-chart-v1',
        timezone: 'Asia/Shanghai',
        trueSolarTime: false,
        dayBoundary: 'late-zi-23',
        yearBoundary: 'lichun',
        monthBoundary: 'solar-term',
        calendar: 'solar',
      },
    })

    expect(() =>
      buildBaZiChartFromBirthInfo({
        name: '用户',
        gender: '女',
        birthDate: new Date(2024, 1, 4),
        isLunar: true,
        birthTime: 12,
      }),
    ).toThrow(/solar/)
  })

  it('drops punctuation-only birth names instead of storing shell labels', () => {
    const chart = buildBaZiChartFromBirthInfo({
      name: '————',
      gender: '男',
      birthDate: new Date(1990, 0, 1, 12, 0, 0),
      isLunar: false,
      birthTime: 12,
    })
    expect(chart.name).toBe('')
  })
})
