import type { FourPillars } from '../types'
import { readSubstantialChartString } from '../../shared/chartString'

export type TenGodName =
  | '比肩'
  | '劫财'
  | '食神'
  | '伤官'
  | '偏财'
  | '正财'
  | '七杀'
  | '正官'
  | '偏印'
  | '正印'

const STEM_ORDER = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const

type Stem = (typeof STEM_ORDER)[number]

const isStem = (value: string): value is Stem => STEM_ORDER.includes(value as Stem)

const elementIndex = (stem: Stem): number => Math.floor(STEM_ORDER.indexOf(stem) / 2)

const isYang = (stem: Stem): boolean => STEM_ORDER.indexOf(stem) % 2 === 0

/**
 * Derive the ten-god relation of `other` relative to `dayMaster`.
 * Same polarity among the generating/controlling cycle → 偏*; opposite → 正*.
 */
export const tenGodBetween = (dayMaster: string, other: string): TenGodName => {
  const day = readSubstantialChartString(dayMaster) ?? ''
  const peer = readSubstantialChartString(other) ?? ''
  if (!isStem(day) || !isStem(peer)) {
    throw new Error(`Invalid stem pair: ${dayMaster}/${other}`)
  }

  const dayElement = elementIndex(day)
  const otherElement = elementIndex(peer)
  const samePolarity = isYang(day) === isYang(peer)
  const delta = (otherElement - dayElement + 5) % 5

  if (delta === 0) return samePolarity ? '比肩' : '劫财'
  if (delta === 1) return samePolarity ? '食神' : '伤官'
  if (delta === 2) return samePolarity ? '偏财' : '正财'
  if (delta === 3) return samePolarity ? '七杀' : '正官'
  return samePolarity ? '偏印' : '正印'
}

export type TenGodsDerivation = {
  dayMaster: string
  byPillar: {
    year: TenGodName
    month: TenGodName
    day: TenGodName
    hour: TenGodName
  }
  summary: string[]
}

export const deriveTenGodsForPillars = (fourPillars: FourPillars): TenGodsDerivation => {
  const dayMaster = readSubstantialChartString(fourPillars.day.stem)
  if (!dayMaster) {
    throw new Error('Invalid day master stem for ten gods')
  }
  const yearStem = readSubstantialChartString(fourPillars.year.stem)
  const monthStem = readSubstantialChartString(fourPillars.month.stem)
  const dayStem = readSubstantialChartString(fourPillars.day.stem)
  const hourStem = readSubstantialChartString(fourPillars.hour.stem)
  if (!yearStem || !monthStem || !dayStem || !hourStem) {
    throw new Error('Invalid pillar stems for ten gods')
  }
  const byPillar = {
    year: tenGodBetween(dayMaster, yearStem),
    month: tenGodBetween(dayMaster, monthStem),
    day: tenGodBetween(dayMaster, dayStem),
    hour: tenGodBetween(dayMaster, hourStem),
  }

  const summary = [...new Set([byPillar.year, byPillar.month, byPillar.hour])]

  return { dayMaster, byPillar, summary }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳 tenGods（{} / [] / summary:[] / byPillar:{} / 空白标签）不算有效十神信号 */
export const hasValidTenGodsSignal = (tenGods: unknown): boolean => {
  if (Array.isArray(tenGods)) {
    return tenGods.length > 0
  }
  if (!isRecord(tenGods)) return false
  if (
    Array.isArray(tenGods.summary) &&
    tenGods.summary.some((item) => Boolean(readSubstantialChartString(item)))
  ) {
    return true
  }
  const byPillar = isRecord(tenGods.byPillar) ? tenGods.byPillar : null
  return byPillar
    ? Object.values(byPillar).some((item) => Boolean(readSubstantialChartString(item)))
    : false
}

export const readMonthTenGod = (tenGods: unknown): string | null => {
  if (!hasValidTenGodsSignal(tenGods) || !isRecord(tenGods) || !isRecord(tenGods.byPillar)) {
    return null
  }
  const month = tenGods.byPillar.month
  return readSubstantialChartString(month) ?? null
}
