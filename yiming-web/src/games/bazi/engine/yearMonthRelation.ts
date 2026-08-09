import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziYearMonthRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziYearMonthRelation = {
  kind: BaziYearMonthRelationKind
  yearBranch: string
  monthBranch: string
}

/**
 * 年支与月支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziYearMonthRelation = (input: {
  yearBranch?: string
  monthBranch?: string
}): BaziYearMonthRelation | undefined => {
  const yearBranch = readSubstantialChartString(input.yearBranch)
  const monthBranch = readSubstantialChartString(input.monthBranch)
  if (!yearBranch || !monthBranch) return undefined
  const kind =
    relateBranches(yearBranch, monthBranch) ??
    (areHaiBranches(yearBranch, monthBranch)
      ? ('六害' as const)
      : areXingBranches(yearBranch, monthBranch)
        ? ('相刑' as const)
        : areBanHeBranches(yearBranch, monthBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, yearBranch, monthBranch }
}
