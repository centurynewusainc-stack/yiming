import { getKongBranchesForDay, resolveXunShou } from '../shared/xunKong'
import { readSubstantialChartString } from '../shared/chartString'

export type LiuyaoKongWangRole = '用神' | '世爻' | '应爻'

export type LiuyaoKongWang = {
  role: LiuyaoKongWangRole
  yaoPosition: number
  branch: string
  xunShou: string
  emptyBranches: [string, string]
}

/**
 * 用神/世/应爻支落入日旬空亡（启发式；优先用神，禁止写成必然无效）
 */
export const findLiuyaoKongWang = (input: {
  dayGanZhi?: string
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  useGodYaoPositions?: number[]
}): LiuyaoKongWang | undefined => {
  const xunShou = resolveXunShou(input.dayGanZhi)
  const emptyBranches = getKongBranchesForDay(input.dayGanZhi)
  if (!xunShou || !emptyBranches || !input.yaoBranches || input.yaoBranches.length !== 6) {
    return undefined
  }

  const candidates: Array<{ role: LiuyaoKongWangRole; yaoPosition: number }> = [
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
    const branch = readSubstantialChartString(input.yaoBranches[candidate.yaoPosition - 1])
    if (!branch || !emptyBranches.includes(branch)) continue
    return {
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      branch,
      xunShou,
      emptyBranches,
    }
  }
  return undefined
}
