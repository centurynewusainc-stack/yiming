import { describe, expect, it } from 'vitest'

import { hasValidBaziChartSignal, hasBaziSkippedReason, readBaziSkippedReason } from './chartAnchor'

describe('hasValidBaziChartSignal', () => {
  it('rejects empty shells, skipped charts, and blank field shells', () => {
    expect(hasValidBaziChartSignal({})).toBe(false)
    expect(hasValidBaziChartSignal({ question: 'test' })).toBe(false)
    expect(hasValidBaziChartSignal({ skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' })).toBe(false)
    expect(hasValidBaziChartSignal({ skippedReason: '—' })).toBe(false)
    expect(hasValidBaziChartSignal({ skippedReason: '   ', dayMaster: '甲' })).toBe(true)
    expect(hasValidBaziChartSignal({ dayMaster: '   ' })).toBe(false)
    expect(hasValidBaziChartSignal({ dayMaster: '—' })).toBe(false)
    expect(hasValidBaziChartSignal({ tenGods: {} })).toBe(false)
    expect(hasValidBaziChartSignal({ dayMasterRoots: { hasRoot: false } })).toBe(false)
    expect(hasValidBaziChartSignal({ fourPillars: {} })).toBe(false)
    expect(hasValidBaziChartSignal({ fourPillars: { day: { stem: ' ', branch: ' ' } } })).toBe(false)
    expect(hasValidBaziChartSignal({ fourPillars: { day: { stem: '—', branch: '·' } } })).toBe(false)
    expect(hasValidBaziChartSignal({ pillars: { day: '——' } })).toBe(false)
  })

  it('treats punctuation-only skippedReason as missing skip marker', () => {
    expect(hasBaziSkippedReason({ skippedReason: '—' })).toBe(false)
    expect(hasBaziSkippedReason({ skippedReason: '   ' })).toBe(false)
    expect(readBaziSkippedReason({ skippedReason: '出生信息不完整' })).toBe('出生信息不完整')
  })

  it('accepts charts with any valid bazi program signal', () => {
    expect(hasValidBaziChartSignal({ dayMaster: '甲' })).toBe(true)
    expect(hasValidBaziChartSignal({ dayMasterStrength: { label: '偏弱' } })).toBe(true)
    expect(hasValidBaziChartSignal({ tenGods: { summary: ['正印'] } })).toBe(true)
    expect(
      hasValidBaziChartSignal({
        dayMasterRoots: { dayMaster: '甲', hasRoot: true, rootedPillars: ['month'] },
      }),
    ).toBe(true)
    expect(
      hasValidBaziChartSignal({
        fourPillars: {
          day: { stem: '甲', branch: '子' },
        },
      }),
    ).toBe(true)
    expect(
      hasValidBaziChartSignal({
        fourPillars: {
          year: '甲子',
          month: '乙丑',
          day: '丙寅',
          hour: '丁卯',
        },
      }),
    ).toBe(true)
    expect(hasValidBaziChartSignal({ pillars: { day: '丙寅' } })).toBe(true)
  })
})
