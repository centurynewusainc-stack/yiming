import { readSubstantialChartString } from '../shared/chartString'

/** 增删卜易进神简表（启发式；禁止写成必然成败） */
export const BRANCH_HUA_JIN: Record<string, string> = {
  亥: '子',
  寅: '卯',
  巳: '午',
  申: '酉',
}

/** 增删卜易退神简表（启发式；禁止写成必然成败） */
export const BRANCH_HUA_TUI: Record<string, string> = {
  子: '亥',
  卯: '寅',
  午: '巳',
  酉: '申',
}

export type LiuyaoHuaJinTuiRole = '用神' | '世爻' | '应爻' | '动爻'

export type LiuyaoHuaJinTuiKind = '化进' | '化退'

export type LiuyaoHuaJinTui = {
  kind: LiuyaoHuaJinTuiKind
  role: LiuyaoHuaJinTuiRole
  yaoPosition: number
  originalBranch: string
  changedBranch: string
}

const classifyHuaJinTui = (
  originalBranch: string,
  changedBranch: string,
): LiuyaoHuaJinTuiKind | undefined => {
  if (BRANCH_HUA_JIN[originalBranch] === changedBranch) return '化进'
  if (BRANCH_HUA_TUI[originalBranch] === changedBranch) return '化退'
  return undefined
}

/**
 * 动爻按进神/退神简表化进或化退（启发式；优先用神动爻，禁止写成必然成败）
 */
export const findLiuyaoHuaJinTui = (input: {
  movingLines?: number[]
  worldYao?: number
  responseYao?: number
  yaoBranches?: string[]
  changedBranches?: string[]
  changedRelations?: Array<{
    yaoPosition: number
    originalBranch: string
    changedBranch: string
  }>
  useGodYaoPositions?: number[]
}): LiuyaoHuaJinTui | undefined => {
  const movingLines = (input.movingLines ?? []).filter(
    (position) => Number.isInteger(position) && position >= 1 && position <= 6,
  )
  if (movingLines.length === 0) return undefined

  const pairAt = (
    yaoPosition: number,
  ): { originalBranch: string; changedBranch: string } | undefined => {
    const fromRelation = input.changedRelations?.find((item) => item.yaoPosition === yaoPosition)
    if (fromRelation) {
      const originalBranch = readSubstantialChartString(fromRelation.originalBranch)
      const changedBranch = readSubstantialChartString(fromRelation.changedBranch)
      if (originalBranch && changedBranch) return { originalBranch, changedBranch }
    }
    if (input.yaoBranches?.length === 6 && input.changedBranches?.length === 6) {
      const originalBranch = readSubstantialChartString(input.yaoBranches[yaoPosition - 1])
      const changedBranch = readSubstantialChartString(input.changedBranches[yaoPosition - 1])
      if (originalBranch && changedBranch) return { originalBranch, changedBranch }
    }
    return undefined
  }

  const candidates: Array<{ role: LiuyaoHuaJinTuiRole; yaoPosition: number }> = [
    ...(input.useGodYaoPositions ?? [])
      .filter((position) => movingLines.includes(position))
      .map((yaoPosition) => ({ role: '用神' as const, yaoPosition })),
    ...(typeof input.worldYao === 'number' && movingLines.includes(input.worldYao)
      ? [{ role: '世爻' as const, yaoPosition: input.worldYao }]
      : []),
    ...(typeof input.responseYao === 'number' && movingLines.includes(input.responseYao)
      ? [{ role: '应爻' as const, yaoPosition: input.responseYao }]
      : []),
    ...movingLines.map((yaoPosition) => ({ role: '动爻' as const, yaoPosition })),
  ]

  const seen = new Set<number>()
  for (const candidate of candidates) {
    if (seen.has(candidate.yaoPosition)) continue
    seen.add(candidate.yaoPosition)
    const pair = pairAt(candidate.yaoPosition)
    if (!pair) continue
    const kind = classifyHuaJinTui(pair.originalBranch, pair.changedBranch)
    if (!kind) continue
    return {
      kind,
      role: candidate.role,
      yaoPosition: candidate.yaoPosition,
      originalBranch: pair.originalBranch,
      changedBranch: pair.changedBranch,
    }
  }
  return undefined
}
