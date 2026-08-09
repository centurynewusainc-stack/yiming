import {
  areHaiBranches,
  areXingBranches,
  relateBranches,
  type BranchRelationKind,
} from '../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoWorldResponseRelationKind = BranchRelationKind | '六害' | '相刑'

export type LiuyaoWorldResponseRelation = {
  kind: LiuyaoWorldResponseRelationKind
  worldYao: number
  responseYao: number
  worldBranch: string
  responseBranch: string
}

/**
 * 世应地支六冲/六合/六害/相刑（启发式；禁止写成必然吉凶；优先级：冲>合>害>刑）
 */
export const findLiuyaoWorldResponseRelation = (input: {
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
}): LiuyaoWorldResponseRelation | undefined => {
  const { worldYao, responseYao, yaoBranches } = input
  if (
    typeof worldYao !== 'number' ||
    typeof responseYao !== 'number' ||
    !yaoBranches ||
    yaoBranches.length !== 6 ||
    worldYao < 1 ||
    worldYao > 6 ||
    responseYao < 1 ||
    responseYao > 6
  ) {
    return undefined
  }
  const worldBranch = readSubstantialChartString(yaoBranches[worldYao - 1])
  const responseBranch = readSubstantialChartString(yaoBranches[responseYao - 1])
  if (!worldBranch || !responseBranch) return undefined
  const kind =
    relateBranches(worldBranch, responseBranch) ??
    (areHaiBranches(worldBranch, responseBranch)
      ? ('六害' as const)
      : areXingBranches(worldBranch, responseBranch)
        ? ('相刑' as const)
        : undefined)
  if (!kind) return undefined
  return { kind, worldYao, responseYao, worldBranch, responseBranch }
}
