import { describe, expect, it } from 'vitest'

import { suggestYingQiHints } from './yingQi'

describe('liuyao yingQi hints', () => {
  it('suggests near-term window when moving lines exist', () => {
    const hints = suggestYingQiHints({
      movingLines: [3],
      dayBranch: '子',
      monthBranch: '寅',
      useGodPositions: [3],
    })

    expect(hints.primaryWindow).toBe('7天')
    expect(hints.reasons.some((item) => item.includes('动爻'))).toBe(true)
    expect(hints.method).toBe('yingqi-hint-v1')
  })

  it('suggests longer window for quiet charts', () => {
    const hints = suggestYingQiHints({
      movingLines: [],
      dayBranch: '午',
      monthBranch: '巳',
      useGodPositions: [1],
    })

    expect(hints.primaryWindow).toBe('30天')
    expect(hints.reasons.length).toBeGreaterThan(0)
  })

  it('ignores blank dayBranch and monthBranch shells in reasons', () => {
    const moving = suggestYingQiHints({
      movingLines: [2],
      dayBranch: '   ',
      monthBranch: '  ',
    })
    expect(moving.reasons.some((item) => item.includes('日辰在'))).toBe(false)

    const quiet = suggestYingQiHints({
      movingLines: [],
      dayBranch: ' ',
      monthBranch: '   ',
    })
    expect(quiet.reasons.some((item) => item.includes('月建在'))).toBe(false)

    const punct = suggestYingQiHints({
      movingLines: [2],
      dayBranch: '—',
      monthBranch: '·',
    })
    expect(punct.reasons.some((item) => item.includes('日辰在'))).toBe(false)
  })
})
