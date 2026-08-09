import { areBanHeBranches } from '../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoMonthBanHeRole = '用神' | '世爻' | '应爻'

export type LiuyaoMonthBanHe = {
  role: LiuyaoMonthBanHeRole
  yaoPosition: number
  yaoBranch: string
  monthBranch: string
}

/**
 * 月建与用神/世/应半合（三合局半合；启发式；优先用神，禁止写成必然顺利）
 */
export const findLiuyaoMonthBanHe = (input: {
  monthBranch?: string
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  useGodYaoPositions?: number[]
}): LiuyaoMonthBanHe | undefined => {
  const monthBranch = readSubstantialChartString(input.monthBranch)
  const { yaoBranches } = input
  if (!monthBranch || !yaoBranches || yaoBranches.length !== 6) return undefined

  const candidates: Array<{ role: LiuyaoMonthBanHeRole; yaoPosition: number }> = [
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
    if (!areBanHeBranches(monthBranch, yaoBranch)) continue
    return {
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      yaoBranch,
      monthBranch,
    }
  }
  return undefined
}
