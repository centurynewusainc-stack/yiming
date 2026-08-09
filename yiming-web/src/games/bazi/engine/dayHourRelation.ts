import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziDayHourRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziDayHourRelation = {
  kind: BaziDayHourRelationKind
  dayBranch: string
  hourBranch: string
}

/**
 * 日支与时支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziDayHourRelation = (input: {
  dayBranch?: string
  hourBranch?: string
}): BaziDayHourRelation | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const hourBranch = readSubstantialChartString(input.hourBranch)
  if (!dayBranch || !hourBranch) return undefined
  const kind =
    relateBranches(dayBranch, hourBranch) ??
    (areHaiBranches(dayBranch, hourBranch)
      ? ('六害' as const)
      : areXingBranches(dayBranch, hourBranch)
        ? ('相刑' as const)
        : areBanHeBranches(dayBranch, hourBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, dayBranch, hourBranch }
}
