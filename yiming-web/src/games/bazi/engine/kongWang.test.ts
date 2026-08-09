import { describe, expect, it } from 'vitest'

import { findBaziKongWang } from './kongWang'

describe('bazi kongWang', () => {
  it('prefers month branch emptiness over hour/year', () => {
    // 甲子日 → 戌亥空
    const hit = findBaziKongWang({
      dayGanZhi: '甲子',
      yearBranch: '戌',
      monthBranch: '亥',
      hourBranch: '戌',
    })
    expect(hit).toEqual({
      pillar: 'month',
      branch: '亥',
      xunShou: '甲子',
      emptyBranches: ['戌', '亥'],
    })
  })

  it('falls back to hour then year', () => {
    expect(
      findBaziKongWang({
        dayGanZhi: '甲子',
        yearBranch: '子',
        monthBranch: '寅',
        hourBranch: '戌',
      })?.pillar,
    ).toBe('hour')
    expect(
      findBaziKongWang({
        dayGanZhi: '甲子',
        yearBranch: '戌',
        monthBranch: '寅',
        hourBranch: '午',
      })?.pillar,
    ).toBe('year')
  })

  it('returns undefined when no pillar branch is empty', () => {
    expect(
      findBaziKongWang({
        dayGanZhi: '甲子',
        yearBranch: '子',
        monthBranch: '寅',
        hourBranch: '午',
      }),
    ).toBeUndefined()
  })
})
