import { describe, expect, it } from 'vitest'

import { findLiuyaoKongWang } from './kongWang'

describe('liuyao kongWang', () => {
  it('detects use-god branch in day xun emptiness first', () => {
    // 甲子日 → 戌亥空；用神在6爻戌
    const hit = findLiuyaoKongWang({
      dayGanZhi: '甲子',
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      useGodYaoPositions: [6],
    })
    expect(hit).toEqual({
      role: '用神',
      yaoPosition: 6,
      branch: '戌',
      xunShou: '甲子',
      emptyBranches: ['戌', '亥'],
    })
  })

  it('falls back to world yao when use god is not empty', () => {
    const hit = findLiuyaoKongWang({
      dayGanZhi: '甲子',
      worldYao: 6,
      responseYao: 3,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      useGodYaoPositions: [1],
    })
    expect(hit?.role).toBe('世爻')
    expect(hit?.branch).toBe('戌')
  })

  it('returns undefined when no key yao is empty', () => {
    expect(
      findLiuyaoKongWang({
        dayGanZhi: '甲子',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '酉'],
      }),
    ).toBeUndefined()
  })
})
