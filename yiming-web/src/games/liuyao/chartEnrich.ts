import { getYaoBranchesForHexagram } from './najia'
import { deriveSixRelationsForBranches, type SixRelationName } from './sixRelations'
import { getSixSpiritsForDayGanZhi, type SixSpiritName } from './sixSpirits'
import { describeMovingLineRelations, type MovingLineRelation } from './movingRelations'
import { readSubstantialChartString, readGanZhiParts, readYaoBranches } from '../shared/chartString'

export type LiuYaoChartEnrichment = {
  yaoBranches: string[]
  dayBranch?: string
  dayGanZhi?: string
  monthBranch?: string
  sixRelations?: SixRelationName[]
  sixSpirits?: SixSpiritName[]
}

/**
 * 为本卦补齐纳甲地支、日/月支、六亲与六神（有日辰时）。
 */
export const enrichLiuYaoChartFields = (input: {
  hexagramName: string
  dayGanZhi?: string
  monthGanZhi?: string
}): LiuYaoChartEnrichment => {
  const hexagramName = readSubstantialChartString(input.hexagramName)
  if (!hexagramName) {
    return { yaoBranches: [] }
  }
  const yaoBranches = getYaoBranchesForHexagram(hexagramName)
  const dayParts = readGanZhiParts(input.dayGanZhi)
  const monthParts = readGanZhiParts(input.monthGanZhi)
  const dayBranch = dayParts?.branch
  const monthBranch = monthParts?.branch
  const dayGanZhi = dayParts?.ganZhi
  const sixRelations =
    dayBranch && yaoBranches.length === 6
      ? deriveSixRelationsForBranches(dayBranch, yaoBranches)
      : undefined
  const sixSpirits = dayGanZhi ? getSixSpiritsForDayGanZhi(dayGanZhi) : undefined

  return {
    yaoBranches,
    ...(dayBranch ? { dayBranch } : {}),
    ...(dayGanZhi ? { dayGanZhi } : {}),
    ...(monthBranch ? { monthBranch } : {}),
    ...(sixRelations ? { sixRelations } : {}),
    ...(sixSpirits ? { sixSpirits } : {}),
  }
}

export const enrichMovingRelations = (input: {
  movingLines: number[]
  yaoBranches?: string[]
  dayBranch?: string
}): MovingLineRelation[] | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const yaoBranches = readYaoBranches(input.yaoBranches)
  if (!dayBranch || !yaoBranches || input.movingLines.length === 0) return undefined
  const relations = describeMovingLineRelations({
    movingLines: input.movingLines,
    yaoBranches,
    dayBranch,
  })
  return relations.length > 0 ? relations : undefined
}
