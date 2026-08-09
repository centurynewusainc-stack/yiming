import { describe, expect, it } from 'vitest'

import { hasValidConsultationChartSignal, shouldUseFallbackReportOnly } from './chartSignalGate'

describe('hasValidConsultationChartSignal', () => {
  it('treats skipped bazi charts as valid for fallback display', () => {
    expect(
      hasValidConsultationChartSignal('bazi', {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      }),
    ).toBe(true)
  })

  it('rejects bare chart shells across methods', () => {
    expect(hasValidConsultationChartSignal('liuyao', {})).toBe(false)
    expect(hasValidConsultationChartSignal('qimen', { question: 'test' })).toBe(false)
    expect(hasValidConsultationChartSignal('bazi', {})).toBe(false)
    expect(hasValidConsultationChartSignal('zhougong', { keywords: [''] })).toBe(false)
    expect(hasValidConsultationChartSignal('palmistry', { lifeLine: '   ' })).toBe(false)
    expect(hasValidConsultationChartSignal('zhougong', { keywords: ['—', '·'] })).toBe(false)
    expect(hasValidConsultationChartSignal('zhougong', { fortune: 'neutral' })).toBe(false)
    expect(hasValidConsultationChartSignal('palmistry', { lifeLine: '—', headLine: '·' })).toBe(false)
    expect(hasValidConsultationChartSignal('bazi', { skippedReason: '—', dayMaster: '甲' })).toBe(true)
  })
})

describe('shouldUseFallbackReportOnly', () => {
  it('uses fallback only for skipped bazi charts', () => {
    expect(
      shouldUseFallbackReportOnly('bazi', {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      }),
    ).toBe(true)
  })

  it('uses fallback only for bare chart shells', () => {
    expect(shouldUseFallbackReportOnly('liuyao', { question: 'test' })).toBe(true)
    expect(shouldUseFallbackReportOnly('qimen', { question: 'test' })).toBe(true)
  })

  it('allows merge path when chart has valid program signals', () => {
    expect(
      shouldUseFallbackReportOnly('liuyao', {
        useGod: { relation: '应爻', yaoPositions: [6] },
        worldYao: 3,
        responseYao: 6,
        hexagramName: '水雷屯',
      }),
    ).toBe(false)
  })
})
