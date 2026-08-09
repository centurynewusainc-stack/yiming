import type { FourPillars } from '../types'
import { getHiddenStems } from './hiddenStems'
import { readSubstantialChartString } from '../../shared/chartString'

export type PillarKey = 'year' | 'month' | 'day' | 'hour'

export type DayMasterRoots = {
  dayMaster: string
  rootedPillars: PillarKey[]
  hasRoot: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isPillarKey = (value: unknown): value is PillarKey =>
  value === 'year' || value === 'month' || value === 'day' || value === 'hour'

/** 空壳 dayMasterRoots（{} / 空白或仅标点日主 / 缺 hasRoot / 根气与 hasRoot 不一致）不算有效通根信号 */
export const hasValidDayMasterRootsSignal = (roots: unknown): boolean => {
  if (!isRecord(roots)) return false
  if (!readSubstantialChartString(roots.dayMaster)) return false
  if (typeof roots.hasRoot !== 'boolean') return false
  if (!Array.isArray(roots.rootedPillars)) return false
  if (!roots.rootedPillars.every(isPillarKey)) return false
  if (roots.hasRoot) return roots.rootedPillars.length > 0
  return roots.rootedPillars.length === 0
}

export const deriveDayMasterRoots = (fourPillars: FourPillars): DayMasterRoots => {
  const dayMaster = readSubstantialChartString(fourPillars.day.stem) ?? ''
  if (!dayMaster) {
    return { dayMaster: '', rootedPillars: [], hasRoot: false }
  }

  const rootedPillars = (Object.entries(fourPillars) as Array<[PillarKey, { branch: string }]>).flatMap(
    ([key, pillar]) => {
      const branch = readSubstantialChartString(pillar.branch)
      if (!branch) return []
      return getHiddenStems(branch).includes(dayMaster) ? [key] : []
    },
  )

  return {
    dayMaster,
    rootedPillars,
    hasRoot: rootedPillars.length > 0,
  }
}
