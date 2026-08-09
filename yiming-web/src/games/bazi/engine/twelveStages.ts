import type { FourPillars } from '../types'
import { readSubstantialChartString } from '../../shared/chartString'

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'] as const

export type TwelveStageName = (typeof STAGES)[number]

/** 阳干长生地支；阴干同表但逆行 */
const CHANG_SHENG_BRANCH: Record<string, string> = {
  甲: '亥',
  乙: '午',
  丙: '寅',
  丁: '酉',
  戊: '寅',
  己: '酉',
  庚: '巳',
  辛: '子',
  壬: '申',
  癸: '卯',
}

const isYangStem = (stem: string): boolean => STEMS.indexOf(stem as (typeof STEMS)[number]) % 2 === 0

export const getTwelveStage = (stem: string, branch: string): TwelveStageName => {
  const normalizedStem = readSubstantialChartString(stem)
  const normalizedBranch = readSubstantialChartString(branch)
  if (!normalizedStem || !normalizedBranch) {
    throw new Error(`Invalid stem/branch for twelve stages: ${stem}/${branch}`)
  }

  const changSheng = CHANG_SHENG_BRANCH[normalizedStem]
  const stemIndex = STEMS.indexOf(normalizedStem as (typeof STEMS)[number])
  const branchIndex = BRANCHES.indexOf(normalizedBranch as (typeof BRANCHES)[number])
  const changIndex = BRANCHES.indexOf(changSheng as (typeof BRANCHES)[number])

  if (stemIndex < 0 || branchIndex < 0 || changIndex < 0) {
    throw new Error(`Invalid stem/branch for twelve stages: ${stem}/${branch}`)
  }

  const offset = isYangStem(normalizedStem)
    ? (branchIndex - changIndex + 12) % 12
    : (changIndex - branchIndex + 12) % 12

  return STAGES[offset]
}

export type TwelveStagesDerivation = {
  dayMaster: string
  byPillar: {
    year: TwelveStageName
    month: TwelveStageName
    day: TwelveStageName
    hour: TwelveStageName
  }
}

export const deriveTwelveStagesForPillars = (fourPillars: FourPillars): TwelveStagesDerivation => {
  const dayMaster = readSubstantialChartString(fourPillars.day.stem)
  if (!dayMaster) {
    throw new Error('Invalid day master stem for twelve stages')
  }
  const yearBranch = readSubstantialChartString(fourPillars.year.branch)
  const monthBranch = readSubstantialChartString(fourPillars.month.branch)
  const dayBranch = readSubstantialChartString(fourPillars.day.branch)
  const hourBranch = readSubstantialChartString(fourPillars.hour.branch)
  if (!yearBranch || !monthBranch || !dayBranch || !hourBranch) {
    throw new Error('Invalid pillar branches for twelve stages')
  }

  return {
    dayMaster,
    byPillar: {
      year: getTwelveStage(dayMaster, yearBranch),
      month: getTwelveStage(dayMaster, monthBranch),
      day: getTwelveStage(dayMaster, dayBranch),
      hour: getTwelveStage(dayMaster, hourBranch),
    },
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳 twelveStages（{} / byPillar:{} / 空白或仅标点标签）不算有效十二长生信号 */
export const hasValidTwelveStagesSignal = (twelveStages: unknown): boolean => {
  if (!isRecord(twelveStages)) return false
  const byPillar = isRecord(twelveStages.byPillar) ? twelveStages.byPillar : null
  return byPillar
    ? Object.values(byPillar).some((item) => Boolean(readSubstantialChartString(item)))
    : false
}

export const readMonthTwelveStage = (twelveStages: unknown): string | null => {
  if (!hasValidTwelveStagesSignal(twelveStages) || !isRecord(twelveStages) || !isRecord(twelveStages.byPillar)) {
    return null
  }
  const month = twelveStages.byPillar.month
  return readSubstantialChartString(month) ?? null
}
