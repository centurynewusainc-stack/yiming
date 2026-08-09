import { describe, expect, it } from 'vitest'

import { enrichLiuYaoChartFields } from './chartEnrich'

describe('liuyao chartEnrich', () => {
  it('attaches najia branches and six relations when day branch exists', () => {
    const enriched = enrichLiuYaoChartFields({
      hexagramName: '乾为天',
      dayGanZhi: '甲子',
      monthGanZhi: '丙寅',
    })

    expect(enriched.yaoBranches).toEqual(['子', '寅', '辰', '午', '申', '戌'])
    expect(enriched.dayBranch).toBe('子')
    expect(enriched.monthBranch).toBe('寅')
    expect(enriched.sixRelations).toEqual(['兄弟', '子孙', '官鬼', '妻财', '父母', '官鬼'])
    expect(enriched.sixSpirits).toEqual(['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'])
  })

  it('still returns branches without six relations when no day pillar', () => {
    const enriched = enrichLiuYaoChartFields({
      hexagramName: '天地否',
    })

    expect(enriched.yaoBranches).toEqual(['未', '巳', '卯', '午', '申', '戌'])
    expect(enriched.dayBranch).toBeUndefined()
    expect(enriched.sixRelations).toBeUndefined()
  })

  it('returns empty branches for blank hexagram name shells', () => {
    expect(enrichLiuYaoChartFields({ hexagramName: '   ' })).toEqual({ yaoBranches: [] })
  })

  it('does not enrich moving relations from blank yaoBranches shells', async () => {
    const { enrichMovingRelations } = await import('./chartEnrich')
    expect(
      enrichMovingRelations({
        movingLines: [1, 4],
        yaoBranches: ['子', '  ', '辰', '午', '申', '戌'],
        dayBranch: '子',
      }),
    ).toBeUndefined()
    expect(
      enrichMovingRelations({
        movingLines: [1],
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        dayBranch: '  ',
      }),
    ).toBeUndefined()
  })
})
