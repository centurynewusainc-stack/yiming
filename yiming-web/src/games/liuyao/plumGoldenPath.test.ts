import { describe, expect, it } from 'vitest'

import { generateHexagram, generatePlumBlossomHexagram } from './logic'
import { selectUseGod } from './useGod'
import { suggestYingQiHints } from './yingQi'

describe('liuyao plum + useGod golden path', () => {
  it('enriches plum blossom with najia six relations and use god', () => {
    const chart = generatePlumBlossomHexagram(2024, 7, 21, 14, '事业是否适合推进', new Date(2024, 6, 21, 14, 0, 0))

    expect(chart.method).toBe('plum')
    expect(chart.yaoBranches).toHaveLength(6)
    expect(chart.dayBranch).toBeTruthy()
    expect(chart.sixRelations).toHaveLength(6)
    expect(chart.sixSpirits).toHaveLength(6)
    expect(chart.movingLines).toHaveLength(1)

    const useGod = selectUseGod({
      category: 'career',
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })
    expect(useGod.relation === '官鬼' || useGod.relation === '世爻').toBe(true)

    const yingQi = suggestYingQiHints({
      movingLines: chart.movingLines,
      dayBranch: chart.dayBranch,
      monthBranch: chart.monthBranch,
      useGodPositions: useGod.yaoPositions,
    })
    expect(yingQi.primaryWindow).toBe('7天')
  })

  it('coin hexagram at late-zi keeps day branch aligned with late-zi policy', () => {
    const chart = generateHexagram(new Date(2024, 1, 4, 23, 30, 0))

    expect(chart.dayBranch).toBe('亥')
    expect(chart.sixRelations).toHaveLength(6)
    expect(chart.worldYao).toBeGreaterThanOrEqual(1)
    expect(chart.responseYao).toBeGreaterThanOrEqual(1)
  })

  it('plum blossom at late-zi keeps day branch and produces changed relations when moving', () => {
    const chart = generatePlumBlossomHexagram(
      2024,
      2,
      4,
      23,
      '晚子时梅花边界',
      new Date(2024, 1, 4, 23, 30, 0),
    )

    expect(chart.method).toBe('plum')
    expect(chart.dayBranch).toBe('亥')
    expect(chart.movingLines.length).toBeGreaterThan(0)
    expect(chart.changedHexagram?.name).toBeTruthy()
    expect(chart.changedRelations?.length).toBeGreaterThan(0)
  })

  it('plum blossom at early-zi keeps day branch on the new calendar day', () => {
    const chart = generatePlumBlossomHexagram(
      2020,
      1,
      25,
      0,
      '早子时梅花',
      new Date(2020, 0, 25, 0, 30, 0),
    )

    expect(chart.dayBranch).toBe('卯')
    expect(chart.divinationTime?.day).toBe('丁卯')
    expect(chart.movingRelations?.length).toBeGreaterThan(0)
  })

  it('plum blossom around lichun keeps day pillar branch stable across hour change', () => {
    const before = generatePlumBlossomHexagram(2024, 2, 4, 16, '立春前', new Date(2024, 1, 4, 16, 0, 0))
    const after = generatePlumBlossomHexagram(2024, 2, 4, 17, '立春后', new Date(2024, 1, 4, 17, 0, 0))

    expect(before.dayBranch).toBe('戌')
    expect(after.dayBranch).toBe('戌')
    expect(before.divinationTime?.day).toBe('戊戌')
    expect(after.divinationTime?.day).toBe('戊戌')
    expect(before.originalHexagram.name).not.toBe(after.originalHexagram.name)
  })
})
