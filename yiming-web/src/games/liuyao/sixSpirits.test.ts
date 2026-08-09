import { describe, expect, it } from 'vitest'

import { getSixSpiritsForDayBranch, getSixSpiritsForDayGanZhi, hasValidSixSpiritStrings } from './sixSpirits'

describe('liuyao sixSpirits', () => {
  it('starts 青龙 from 甲乙日 rules via day branch mapping', () => {
    // 甲子日（阳日甲类）：初爻起青龙
    expect(getSixSpiritsForDayBranch('子', '甲')).toEqual([
      '青龙',
      '朱雀',
      '勾陈',
      '螣蛇',
      '白虎',
      '玄武',
    ])
  })

  it('shifts start spirit for 丙丁 days', () => {
    expect(getSixSpiritsForDayBranch('午', '丙')[0]).toBe('朱雀')
  })

  it('covers all six spirit names exactly once', () => {
    const spirits = getSixSpiritsForDayBranch('戌', '壬')
    expect(new Set(spirits).size).toBe(6)
    expect(spirits).toHaveLength(6)
  })

  it('rejects blank day ganZhi shells', () => {
    expect(() => getSixSpiritsForDayGanZhi('   ')).toThrow(/Invalid day ganZhi/)
    expect(() => getSixSpiritsForDayGanZhi('甲')).toThrow(/Invalid day ganZhi/)
    expect(getSixSpiritsForDayGanZhi(' 甲子 ')[0]).toBe('青龙')
  })

  it('rejects punctuation-only six spirit shells', () => {
    expect(hasValidSixSpiritStrings(['', '   ', '—'])).toBe(false)
    expect(hasValidSixSpiritStrings(['青龙'])).toBe(true)
  })
})
