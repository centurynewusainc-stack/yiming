import { describe, expect, it } from 'vitest'

import {
  deriveTwelveStagesForPillars,
  getTwelveStage,
  hasValidTwelveStagesSignal,
  readMonthTwelveStage,
} from './twelveStages'

describe('twelveStages', () => {
  it('maps classic stages for 甲', () => {
    expect(getTwelveStage('甲', '亥')).toBe('长生')
    expect(getTwelveStage('甲', '卯')).toBe('帝旺')
    expect(getTwelveStage('甲', '午')).toBe('死')
    expect(getTwelveStage('甲', '未')).toBe('墓')
  })

  it('maps reverse stages for yin stem 乙', () => {
    expect(getTwelveStage('乙', '午')).toBe('长生')
    expect(getTwelveStage('乙', '卯')).toBe('临官')
    expect(getTwelveStage('乙', '寅')).toBe('帝旺')
    expect(getTwelveStage('乙', '亥')).toBe('死')
  })

  it('derives day-master stage on each pillar branch', () => {
    const result = deriveTwelveStagesForPillars({
      year: { stem: '甲', branch: '子' },
      month: { stem: '乙', branch: '亥' },
      day: { stem: '甲', branch: '寅' },
      hour: { stem: '丙', branch: '午' },
    })

    expect(result.dayMaster).toBe('甲')
    expect(result.byPillar.month).toBe('长生')
    expect(result.byPillar.day).toBe('临官')
  })

  it('rejects blank twelveStages shells for program signals', () => {
    for (const twelveStages of [
      {},
      { byPillar: {} },
      { byPillar: { month: '   ' } },
      { byPillar: { month: '—' } },
    ] as const) {
      expect(hasValidTwelveStagesSignal(twelveStages)).toBe(false)
      expect(readMonthTwelveStage(twelveStages)).toBeNull()
    }
    expect(hasValidTwelveStagesSignal({ byPillar: { month: '长生' } })).toBe(true)
    expect(readMonthTwelveStage({ byPillar: { month: '  长生  ' } })).toBe('长生')
  })

  it('trims stem/branch and rejects blank shells when deriving stages', () => {
    expect(getTwelveStage(' 甲 ', ' 亥 ')).toBe('长生')
    expect(() => getTwelveStage('   ', '亥')).toThrow(/Invalid stem\/branch/)
    expect(() => getTwelveStage('甲', '—')).toThrow(/Invalid stem\/branch/)
    expect(() =>
      deriveTwelveStagesForPillars({
        year: { stem: '甲', branch: '子' },
        month: { stem: '乙', branch: '  ' },
        day: { stem: '甲', branch: '寅' },
        hour: { stem: '丙', branch: '午' },
      }),
    ).toThrow(/Invalid pillar branches/)
  })
})
