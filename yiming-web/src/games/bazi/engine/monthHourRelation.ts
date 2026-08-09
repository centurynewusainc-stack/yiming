import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziMonthHourRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziMonthHourRelation = {
  kind: BaziMonthHourRelationKind
  monthBranch: string
  hourBranch: string
}

/**
 * 月支与时支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziMonthHourRelation = (input: {
  monthBranch?: string
  hourBranch?: string
}): BaziMonthHourRelation | undefined => {
  const monthBranch = readSubstantialChartString(input.monthBranch)
  const hourBranch = readSubstantialChartString(input.hourBranch)
  if (!monthBranch || !hourBranch) return undefined
  const kind =
    relateBranches(monthBranch, hourBranch) ??
    (areHaiBranches(monthBranch, hourBranch)
      ? ('六害' as const)
      : areXingBranches(monthBranch, hourBranch)
        ? ('相刑' as const)
        : areBanHeBranches(monthBranch, hourBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, monthBranch, hourBranch }
}
