import { describe, expect, it } from 'vitest'

import { deriveDayMasterRoots, hasValidDayMasterRootsSignal } from './dayMasterRoots'
import {
  assessDayMasterStrength,
  hasValidDayMasterStrengthSignal,
  readDayMasterStrengthEvidence,
  readDayMasterStrengthLabel,
} from './dayMasterStrength'

describe('dayMasterRoots and strength heuristic', () => {
  it('detects roots from hidden stems', () => {
    const roots = deriveDayMasterRoots({
      year: { stem: '庚', branch: '戌' },
      month: { stem: '戊', branch: '寅' },
      day: { stem: '甲', branch: '子' },
      hour: { stem: '丙', branch: '寅' },
    })

    expect(roots.dayMaster).toBe('甲')
    expect(roots.rootedPillars).toEqual(expect.arrayContaining(['month', 'hour']))
    expect(roots.hasRoot).toBe(true)
  })

  it('scores strong tendency when month supports and roots exist', () => {
    const assessment = assessDayMasterStrength({
      year: { stem: '甲', branch: '寅' },
      month: { stem: '乙', branch: '卯' },
      day: { stem: '甲', branch: '寅' },
      hour: { stem: '甲', branch: '子' },
    })

    expect(assessment.label).toBe('偏强')
    expect(assessment.evidence.length).toBeGreaterThan(0)
    expect(assessment.method).toBe('heuristic-v1')
  })

  it('scores weak tendency when month controls and no root', () => {
    const assessment = assessDayMasterStrength({
      year: { stem: '庚', branch: '申' },
      month: { stem: '辛', branch: '酉' },
      day: { stem: '甲', branch: '子' },
      hour: { stem: '庚', branch: '申' },
    })

    expect(assessment.label).toBe('偏弱')
  })

  it('does not fabricate strength from blank day master or month branch shells', () => {
    const assessment = assessDayMasterStrength({
      year: { stem: '甲', branch: '寅' },
      month: { stem: '乙', branch: '  ' },
      day: { stem: '   ', branch: '寅' },
      hour: { stem: '甲', branch: '子' },
    })

    expect(assessment.label).toBe('趋于平衡')
    expect(assessment.score).toBe(0)
    expect(assessment.evidence[0]).toContain('不完整')
  })

  it('does not fabricate roots from blank day master or branch shells', () => {
    expect(
      deriveDayMasterRoots({
        year: { stem: '甲', branch: '寅' },
        month: { stem: '乙', branch: '  ' },
        day: { stem: '   ', branch: '寅' },
        hour: { stem: '甲', branch: '子' },
      }),
    ).toEqual({ dayMaster: '', rootedPillars: [], hasRoot: false })

    expect(
      deriveDayMasterRoots({
        year: { stem: '甲', branch: '寅' },
        month: { stem: '乙', branch: '·' },
        day: { stem: '—', branch: '寅' },
        hour: { stem: '甲', branch: '子' },
      }),
    ).toEqual({ dayMaster: '', rootedPillars: [], hasRoot: false })

    expect(
      hasValidDayMasterRootsSignal(
        deriveDayMasterRoots({
          year: { stem: '甲', branch: '寅' },
          month: { stem: '乙', branch: '卯' },
          day: { stem: ' 甲 ', branch: '寅' },
          hour: { stem: '丙', branch: '寅' },
        }),
      ),
    ).toBe(true)
  })

  it('rejects blank dayMasterRoots shells for program signals', () => {
    for (const roots of [
      {},
      { hasRoot: false },
      { dayMaster: '', hasRoot: false, rootedPillars: [] },
      { dayMaster: '   ', hasRoot: false, rootedPillars: [] },
      { dayMaster: '—', hasRoot: false, rootedPillars: [] },
      { dayMaster: '甲', hasRoot: true, rootedPillars: [] },
      { dayMaster: '甲', hasRoot: false, rootedPillars: ['month'] },
    ] as const) {
      expect(hasValidDayMasterRootsSignal(roots)).toBe(false)
    }
    expect(
      hasValidDayMasterRootsSignal({
        dayMaster: '甲',
        hasRoot: true,
        rootedPillars: ['month'],
      }),
    ).toBe(true)
    expect(
      hasValidDayMasterRootsSignal({
        dayMaster: '甲',
        hasRoot: false,
        rootedPillars: [],
      }),
    ).toBe(true)
  })

  it('rejects blank dayMasterStrength shells for program signals', () => {
    for (const strength of [
      {},
      { label: '' },
      { label: '   ' },
      { label: 'unknown' },
      { evidence: [] },
    ] as const) {
      expect(hasValidDayMasterStrengthSignal(strength)).toBe(false)
      expect(readDayMasterStrengthLabel(strength)).toBeNull()
      expect(readDayMasterStrengthEvidence(strength)).toEqual([])
    }
    expect(hasValidDayMasterStrengthSignal({ label: '偏弱' })).toBe(true)
    expect(readDayMasterStrengthLabel({ label: '  偏弱  ' })).toBe('偏弱')
    expect(readDayMasterStrengthEvidence({ label: '偏弱', evidence: ['  月令克制  ', ''] })).toEqual([
      '月令克制',
    ])
  })
})
