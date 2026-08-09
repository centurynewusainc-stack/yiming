import { describe, expect, it } from 'vitest'

import { readDreamKeywords, readFirstDreamCategoryName, hasValidDreamChartSignal } from './dreamAnchor'

describe('zhougong dreamAnchor', () => {
  it('rejects blank keyword shells', () => {
    expect(readDreamKeywords(['', '   ', null, 1])).toEqual([])
    expect(readDreamKeywords(['—', '·', '（）'])).toEqual([])
    expect(readDreamKeywords(['  考试 ', '', '迟到'])).toEqual(['考试', '迟到'])
  })

  it('rejects blank category name shells', () => {
    expect(readFirstDreamCategoryName([{ name: '' }, { name: '   ' }])).toBeNull()
    expect(readFirstDreamCategoryName([{ name: '—' }, { name: '·' }])).toBeNull()
    expect(readFirstDreamCategoryName([{ name: '  事业学业  ' }])).toBe('事业学业')
  })

  it('rejects blank dream chart shells for knowledge gates', () => {
    expect(
      hasValidDreamChartSignal({
        keywords: ['', '   ', '—'],
        categories: [{ name: '   ' }, { name: '·' }],
        fortune: 'invalid',
      }),
    ).toBe(false)
    expect(hasValidDreamChartSignal({ keywords: ['考试'] })).toBe(true)
    expect(hasValidDreamChartSignal({ categories: [{ name: '事业学业' }] })).toBe(true)
    // 仅有情绪底色、无实质关键词/主题 → 不算有效解梦盘
    expect(hasValidDreamChartSignal({ fortune: 'neutral' })).toBe(false)
    expect(hasValidDreamChartSignal({ keywords: ['—'], fortune: 'good' })).toBe(false)
  })
})
