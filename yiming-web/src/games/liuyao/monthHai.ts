import { areHaiBranches } from '../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoMonthHaiRole = '用神' | '世爻' | '应爻'

export type LiuyaoMonthHai = {
  role: LiuyaoMonthHaiRole
  yaoPosition: number
  yaoBranch: string
  monthBranch: string
}

/**
 * 月建与用神/世/应六害（启发式；优先用神，禁止写成必然凶）
 */
export const findLiuyaoMonthHai = (input: {
  monthBranch?: string
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  useGodYaoPositions?: number[]
}): LiuyaoMonthHai | undefined => {
  const monthBranch = readSubstantialChartString(input.monthBranch)
  const { yaoBranches } = input
  if (!monthBranch || !yaoBranches || yaoBranches.length !== 6) return undefined

  const candidates: Array<{ role: LiuyaoMonthHaiRole; yaoPosition: number }> = [
    ...(input.useGodYaoPositions ?? []).map((yaoPosition) => ({
      role: '用神' as const,
      yaoPosition,
    })),
    ...(typeof input.worldYao === 'number' ? [{ role: '世爻' as const, yaoPosition: input.worldYao }] : []),
    ...(typeof input.responseYao === 'number'
      ? [{ role: '应爻' as const, yaoPosition: input.responseYao }]
      : []),
  ]

  for (const candidate of candidates) {
    if (candidate.yaoPosition < 1 || candidate.yaoPosition > 6) continue
    const yaoBranch = readSubstantialChartString(yaoBranches[candidate.yaoPosition - 1])
    if (!yaoBranch) continue
    if (!areHaiBranches(monthBranch, yaoBranch)) continue
    return {
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      yaoBranch,
      monthBranch,
    }
  }
  return undefined
}
