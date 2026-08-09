import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziYearHourRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziYearHourRelation = {
  kind: BaziYearHourRelationKind
  yearBranch: string
  hourBranch: string
}

/**
 * 年支与时支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziYearHourRelation = (input: {
  yearBranch?: string
  hourBranch?: string
}): BaziYearHourRelation | undefined => {
  const yearBranch = readSubstantialChartString(input.yearBranch)
  const hourBranch = readSubstantialChartString(input.hourBranch)
  if (!yearBranch || !hourBranch) return undefined
  const kind =
    relateBranches(yearBranch, hourBranch) ??
    (areHaiBranches(yearBranch, hourBranch)
      ? ('六害' as const)
      : areXingBranches(yearBranch, hourBranch)
        ? ('相刑' as const)
        : areBanHeBranches(yearBranch, hourBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, yearBranch, hourBranch }
}
