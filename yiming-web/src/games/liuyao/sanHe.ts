import { findSanHeSet } from '../shared/earthlyBranchRelations'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoSanHeRole = '用神' | '世爻' | '应爻'

export type LiuyaoSanHe = {
  role: LiuyaoSanHeRole
  yaoPosition: number
  yaoBranch: string
  dayBranch: string
  monthBranch: string
  label: string
}

/**
 * 日建+月建+用神/世/应恰成三合局（启发式；优先用神，禁止写成必然顺利）
 */
export const findLiuyaoSanHe = (input: {
  dayBranch?: string
  monthBranch?: string
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  useGodYaoPositions?: number[]
}): LiuyaoSanHe | undefined => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  const monthBranch = readSubstantialChartString(input.monthBranch)
  const { yaoBranches } = input
  if (!dayBranch || !monthBranch || !yaoBranches || yaoBranches.length !== 6) return undefined

  const candidates: Array<{ role: LiuyaoSanHeRole; yaoPosition: number }> = [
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
    const set = findSanHeSet(dayBranch, monthBranch, yaoBranch)
    if (!set) continue
    return {
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      yaoBranch,
      dayBranch,
      monthBranch,
      label: set.label,
    }
  }
  return undefined
}
