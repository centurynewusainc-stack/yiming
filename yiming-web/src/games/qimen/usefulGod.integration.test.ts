import { describe, expect, it } from 'vitest'

import { generateQiMenChart } from './logic'

describe('qimen usefulGod integration', () => {
  it('attaches usefulGod palace for career category', () => {
    const chart = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'career' })
    expect(chart.usefulGod?.method).toBe('qimen-useful-god-v1')
    expect(chart.usefulGod?.relationHint).toBe('开门')
    expect(chart.usefulGod?.palacePosition).toBeGreaterThanOrEqual(1)
    expect(chart.keyPoints.some((point) => point.includes('用神宫'))).toBe(true)
  })

  it('attaches 休门 / 生门 usefulGod for family and wealth categories', () => {
    const family = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'family' })
    expect(family.usefulGod?.relationHint).toBe('休门')
    expect(family.usefulGod?.note).toContain('家庭')

    const wealth = generateQiMenChart(new Date(2024, 11, 25, 12, 0, 0), { category: 'wealth' })
    expect(wealth.usefulGod?.relationHint).toBe('生门')
    expect(wealth.usefulGod?.note).toContain('财运')
  })
})
