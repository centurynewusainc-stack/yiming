import {
  areBanHeBranches,
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../../shared/chartString'

export type BaziDayYearRelationKind = BranchRelationKind | '六害' | '相刑' | '半合'

export type BaziDayYearRelation = {
  kind: BaziDayYearRelationKind
  dayBranch: string
  yearBranch: string
}

/**
 * 日支与年支六冲/六合/六害/相刑/半合（启发式；禁止写成必然吉凶或每日运势；优先级：冲>合>害>刑>半合）
 */
export const findBaziDayYearRelation = (input: {
  dayBranch?: string
  yearBranch?: string
}): BaziDayYearRelation | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const yearBranch = readSubstantialChartString(input.yearBranch)
  if (!dayBranch || !yearBranch) return undefined
  const kind =
    relateBranches(dayBranch, yearBranch) ??
    (areHaiBranches(dayBranch, yearBranch)
      ? ('六害' as const)
      : areXingBranches(dayBranch, yearBranch)
        ? ('相刑' as const)
        : areBanHeBranches(dayBranch, yearBranch)
          ? ('半合' as const)
          : undefined)
  if (!kind) return undefined
  return { kind, dayBranch, yearBranch }
}
