import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziDayMonthRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziDayMonthRelation = {
  kind: BaziDayMonthRelationKind
  dayBranch: string
  monthBranch: string
}

/**
 * 日支与月支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziDayMonthRelation = (input: {
  dayBranch?: string
  monthBranch?: string
}): BaziDayMonthRelation | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const monthBranch = readSubstantialChartString(input.monthBranch)
  if (!dayBranch || !monthBranch) return undefined
  const kind =
    relateBranches(dayBranch, monthBranch) ??
    (areHaiBranches(dayBranch, monthBranch)
      ? ('六害' as const)
      : areXingBranches(dayBranch, monthBranch)
        ? ('相刑' as const)
        : areBanHeBranches(dayBranch, monthBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, dayBranch, monthBranch }
}
