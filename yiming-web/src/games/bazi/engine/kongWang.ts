import { getKongBranchesForDay, resolveXunShou } from '../../shared/xunKong'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziKongWangPillar = 'month' | 'hour' | 'year'

export type BaziKongWang = {
  pillar: BaziKongWangPillar
  branch: string
  xunShou: string
  emptyBranches: [string, string]
}

const PILLAR_LABEL: Record<BaziKongWangPillar, string> = {
  month: '月',
  hour: '时',
  year: '年',
}

export const baziKongWangPillarLabel = (pillar: BaziKongWangPillar): string => PILLAR_LABEL[pillar]

/**
 * 月/时/年支落入日旬空亡（启发式；优先月支，禁止写成必然无效或每日运势）
 */
export const findBaziKongWang = (input: {
  dayGanZhi?: string
  yearBranch?: string
  monthBranch?: string
  hourBranch?: string
}): BaziKongWang | undefined => {
  const xunShou = resolveXunShou(input.dayGanZhi)
  const emptyBranches = getKongBranchesForDay(input.dayGanZhi)
  if (!xunShou || !emptyBranches) return undefined

  const candidates: Array<{ pillar: BaziKongWangPillar; branch?: string }> = [
    { pillar: 'month', branch: readSubstantialChartString(input.monthBranch) },
    { pillar: 'hour', branch: readSubstantialChartString(input.hourBranch) },
    { pillar: 'year', branch: readSubstantialChartString(input.yearBranch) },
  ]

  for (const candidate of candidates) {
    if (!candidate.branch || !emptyBranches.includes(candidate.branch)) continue
    return {
      pillar: candidate.pillar,
      branch: candidate.branch,
      xunShou,
      emptyBranches,
    }
  }
  return undefined
}
