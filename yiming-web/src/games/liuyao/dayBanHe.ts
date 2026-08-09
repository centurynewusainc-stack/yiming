import { areBanHeBranches } from '../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoDayBanHeRole = '用神' | '世爻' | '应爻'

export type LiuyaoDayBanHe = {
  role: LiuyaoDayBanHeRole
  yaoPosition: number
  yaoBranch: string
  dayBranch: string
}

/**
 * 日辰与用神/世/应半合（三合局半合；启发式；优先用神，禁止写成必然顺利）
 */
export const findLiuyaoDayBanHe = (input: {
  dayBranch?: string
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  useGodYaoPositions?: number[]
}): LiuyaoDayBanHe | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const { yaoBranches } = input
  if (!dayBranch || !yaoBranches || yaoBranches.length !== 6) return undefined

  const candidates: Array<{ role: LiuyaoDayBanHeRole; yaoPosition: number }> = [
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
    if (!areBanHeBranches(dayBranch, yaoBranch)) continue
    return {
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      yaoBranch,
      dayBranch,
    }
  }
  return undefined
}
