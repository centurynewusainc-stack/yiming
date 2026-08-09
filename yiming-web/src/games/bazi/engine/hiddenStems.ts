import type { FourPillars } from '../types'
import { readSubstantialChartString } from '../../shared/chartString'

const HIDDEN_STEMS: Record<string, string[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '戊', '庚'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
}

export const getHiddenStems = (branch: string): string[] => {
  const key = readSubstantialChartString(branch) ?? ''
  if (!key) return []
  const stems = HIDDEN_STEMS[key]
  if (!stems) {
    throw new Error(`Invalid branch: ${branch}`)
  }
  return [...stems]
}

export type HiddenStemsDerivation = {
  byPillar: {
    year: string[]
    month: string[]
    day: string[]
    hour: string[]
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳 hiddenStems（{} / byPillar:{} / 全空或仅标点藏干）不算有效藏干信号 */
export const hasValidHiddenStemsSignal = (hiddenStems: unknown): boolean => {
  if (!isRecord(hiddenStems)) return false
  const byPillar = isRecord(hiddenStems.byPillar) ? hiddenStems.byPillar : null
  if (!byPillar) return false
  return Object.values(byPillar).some(
    (item) =>
      Array.isArray(item) && item.some((stem) => Boolean(readSubstantialChartString(stem))),
  )
}

export const deriveHiddenStemsForPillars = (fourPillars: FourPillars): HiddenStemsDerivation => ({
  byPillar: {
    year: getHiddenStems(fourPillars.year.branch),
    month: getHiddenStems(fourPillars.month.branch),
    day: getHiddenStems(fourPillars.day.branch),
    hour: getHiddenStems(fourPillars.hour.branch),
  },
})
