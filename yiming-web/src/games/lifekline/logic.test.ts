import { describe, expect, it } from 'vitest'

import { generateLifeKlineData, interpolateKlineData } from './logic'

describe('interpolateKlineData', () => {
  it('does not invent 平/大吉 labels for blank AI summaries on exact ages', () => {
    const data = interpolateKlineData(
      [
        { age: 20, score: 70, summary: '—', yearGanZhi: '甲子', daYun: '乙丑' },
        { age: 30, score: 60, summary: '', yearGanZhi: '甲戌', daYun: '丙寅' },
      ],
      1990,
    )

    const age20 = data.find((item) => item.age === 20)
    const age30 = data.find((item) => item.age === 30)
    expect(age20?.summary).toBe('')
    expect(age30?.summary).toBe('')
    expect(age20?.wuxingAnalysis).toContain('未计算流年干支与大运')
    expect(age20?.wuxingAnalysis).not.toMatch(/平|大吉|大凶/)
  })

  it('keeps substantial AI summary on exact ages', () => {
    const data = interpolateKlineData(
      [{ age: 25, score: 72, summary: '宜稳中求进', yearGanZhi: '乙亥', daYun: '丙寅' }],
      1990,
    )
    expect(data.find((item) => item.age === 25)?.summary).toBe('宜稳中求进')
  })

  it('does not invent fortune labels for interpolated ages', () => {
    const data = interpolateKlineData(
      [
        { age: 10, score: 80, summary: '宜稳', yearGanZhi: '己巳', daYun: '甲子' },
        { age: 20, score: 40, summary: '宜守', yearGanZhi: '己卯', daYun: '乙丑' },
      ],
      1990,
    )
    const mid = data.find((item) => item.age === 15)
    expect(mid?.summary).toBe('')
    expect(mid?.wuxingAnalysis).toContain('评分仅为中性或解释性占位')
    expect(mid?.wuxingAnalysis).not.toMatch(/大吉|大凶|宜稳|宜守/)
  })
})

describe('generateLifeKlineData', () => {
  it('does not invent fortune labels in simulated fallback series', () => {
    const data = generateLifeKlineData(1990, '男')
    expect(data).toHaveLength(100)
    expect(data.every((item) => item.summary === '')).toBe(true)
    expect(data.every((item) => item.wuxingAnalysis.includes('未计算流年干支与大运'))).toBe(true)
    expect(data.some((item) => /大吉|大凶|运势顺遂|宜静守/.test(item.wuxingAnalysis))).toBe(false)
  })
})
