import { Solar } from 'lunar-javascript'

import { getWuxing, ZODIAC_ANIMALS, DIZHI } from '../../../utils/ganzhiUtils'
import type { BaZiChartData, BirthInfo, FourPillars } from '../types'
import { deriveDayMasterRoots } from './dayMasterRoots'
import { assessDayMasterStrength } from './dayMasterStrength'
import { deriveHiddenStemsForPillars } from './hiddenStems'
import { deriveNaYinForPillars } from './naYin'
import { deriveTenGodsForPillars } from './tenGods'
import { deriveTwelveStagesForPillars } from './twelveStages'
import {
  BAZI_ENGINE_POLICY,
  type BaziCivilInput,
  type BaziEngineMeta,
  type BaziPillarsResult,
  type PillarGanZhi,
} from './types'
import { readSubstantialChartString } from '../../shared/chartString'
import { buildBaziCycleFacts, calculateBaziTimeCycles, calculateCurrentBaziTransit, findBaziYearCycle } from '../time'
import { compareTimePolicies } from '../../../time/timePolicyComparison'

const splitGanZhi = (ganZhi: string): PillarGanZhi => {
  const normalized = readSubstantialChartString(ganZhi)
  if (!normalized || normalized.length < 2) {
    throw new Error(`Invalid ganZhi: ${ganZhi}`)
  }

  return {
    stem: normalized.charAt(0),
    branch: normalized.charAt(1),
    ganZhi: normalized,
  }
}

const isGanZhi = (value: string): boolean => /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u.test(value)

const toFourPillars = (pillars: BaziPillarsResult): FourPillars => {
  const year = splitGanZhi(pillars.year)
  const month = splitGanZhi(pillars.month)
  const day = splitGanZhi(pillars.day)
  const hour = splitGanZhi(pillars.hour)
  return {
    year: { stem: year.stem, branch: year.branch },
    month: { stem: month.stem, branch: month.branch },
    day: { stem: day.stem, branch: day.branch },
    hour: { stem: hour.stem, branch: hour.branch },
  }
}

const analyzeWuxing = (fourPillars: FourPillars): Record<string, number> => {
  const wuxingCount: Record<string, number> = {
    金: 0,
    木: 0,
    水: 0,
    火: 0,
    土: 0,
  }

  Object.values(fourPillars).forEach((pillar) => {
    const stemWuxing = getWuxing(pillar.stem)
    const branchWuxing = getWuxing(pillar.branch)
    if (stemWuxing) wuxingCount[stemWuxing] += 1
    if (branchWuxing) wuxingCount[branchWuxing] += 1
  })

  return wuxingCount
}

const zodiacFromYearBranch = (yearBranch: string): string => {
  const branch = readSubstantialChartString(yearBranch)
  if (!branch) {
    throw new Error(`Invalid year branch for zodiac: ${yearBranch}`)
  }
  const index = DIZHI.indexOf(branch as (typeof DIZHI)[number])
  if (index < 0) {
    throw new Error(`Invalid year branch for zodiac: ${yearBranch}`)
  }
  return ZODIAC_ANIMALS[index]
}

/** 公历生日 → 星座（lunar-javascript getXingZuo；统一带「座」后缀） */
const constellationFromCivilDate = (input: {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}): string => {
  const solar = Solar.fromYmdHms(input.year, input.month, input.day, input.hour, input.minute, 0)
  const solarWithConstellation = solar as unknown as { getXingZuo?: () => string }
  const raw = typeof solarWithConstellation.getXingZuo === 'function'
    ? String(solarWithConstellation.getXingZuo() ?? '').trim()
    : ''
  if (!raw) return ''
  return raw.endsWith('座') ? raw : `${raw}座`
}

const buildKeyPoints = (pillars: BaziPillarsResult, dayMaster: string): string[] => [
  `年柱 ${pillars.year}`,
  `月柱 ${pillars.month}`,
  `日柱 ${pillars.day}（日主 ${dayMaster}）`,
  `时柱 ${pillars.hour}`,
]

/**
 * Deterministic four pillars from civil clock time.
 * Uses lunar-javascript with sect=1 so 23:00–24:00 late zi changes the day pillar.
 */
export const calculateBaziPillars = (input: BaziCivilInput): BaziPillarsResult => {
  const minute = input.minute ?? 0
  const solar = Solar.fromYmdHms(input.year, input.month, input.day, input.hour, minute, 0)
  const eightChar = solar.getLunar().getEightChar()
  eightChar.setSect(1)

  return {
    year: eightChar.getYear(),
    month: eightChar.getMonth(),
    day: eightChar.getDay(),
    hour: eightChar.getTime(),
  }
}

export const buildEngineMeta = (): BaziEngineMeta => ({
  engine: 'lunar-javascript',
  policy: BAZI_ENGINE_POLICY,
})

export const buildBaZiChartFromBirthInfo = (birthInfo: BirthInfo): BaZiChartData => {
  if (birthInfo.isLunar) {
    throw new Error('Bazi deterministic chart v1 only accepts solar (公历) birth dates')
  }

  const birthDate = new Date(birthInfo.birthDate)
  const precise = birthInfo.preciseBirth
  const [preciseYear,preciseMonth,preciseDay]=precise?.localDate.split('-').map(Number) || []
  const [preciseHour,preciseMinute]=precise?.localTime.split(':').map(Number) || []
  const year = preciseYear ?? birthDate.getFullYear()
  const month = preciseMonth ?? birthDate.getMonth() + 1
  const day = preciseDay ?? birthDate.getDate()
  const hour = preciseHour ?? birthInfo.birthTime
  const minute = preciseMinute ?? birthDate.getMinutes()

  const pillars = calculateBaziPillars({ year, month, day, hour, minute })
  const fourPillars = toFourPillars(pillars)
  const dayMaster = splitGanZhi(pillars.day).stem
  const tenGods = deriveTenGodsForPillars(fourPillars)
  const hiddenStems = deriveHiddenStemsForPillars(fourPillars)
  const twelveStages = deriveTwelveStagesForPillars(fourPillars)
  const dayMasterRoots = deriveDayMasterRoots(fourPillars)
  const dayMasterStrength = assessDayMasterStrength(fourPillars)
  const naYin = deriveNaYinForPillars(fourPillars)
  const wuxingAnalysis = analyzeWuxing(fourPillars)
  const zodiacAnimal = zodiacFromYearBranch(fourPillars.year.branch)
  const constellation = constellationFromCivilDate({ year, month, day, hour, minute })
  const meta = buildEngineMeta()
  const timeCycles = calculateBaziTimeCycles({ year, month, day, hour, minute }, birthInfo.gender)
  const transit = calculateCurrentBaziTransit()
  const currentYear = transit.civil.year
  const currentCycle = findBaziYearCycle(timeCycles, currentYear)
  const currentTime = currentCycle ? {
    year: currentYear,
    transit,
    daYun: currentCycle.daYun,
    liuNian: currentCycle.liuNian,
    ...(isGanZhi(currentCycle.daYun.ganZhi)
      ? { daYunFacts: buildBaziCycleFacts(fourPillars, currentCycle.daYun.ganZhi) }
      : {}),
    liuNianFacts: buildBaziCycleFacts(fourPillars, currentCycle.liuNian.ganZhi),
    policyVersion: timeCycles.policy.version,
  } : undefined

  return {
    id: `bazi_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    timestamp: Date.now(),
    name: readSubstantialChartString(birthInfo.name) || '',

    gender: birthInfo.gender,
    birthDate: birthInfo.birthDate,
    isLunar: false,
    birthTime: birthInfo.birthTime,
    zodiacAnimal,
    guardianBuddha: '',
    constellation,
    fourPillars,
    wuxingAnalysis,
    personalityTraits: [],
    keyPoints: [
      ...buildKeyPoints(pillars, dayMaster),
      `十神概览：年${tenGods.byPillar.year}、月${tenGods.byPillar.month}、时${tenGods.byPillar.hour}`,
      `日主强弱启发式：${dayMasterStrength.label}（${dayMasterStrength.method}）`,
      `月令十二长生：${twelveStages.byPillar.month}`,
      `日柱纳音：${naYin.byPillar.day}`,
    ],
    pillars: {
      year: splitGanZhi(pillars.year),
      month: splitGanZhi(pillars.month),
      day: splitGanZhi(pillars.day),
      hour: splitGanZhi(pillars.hour),
    },
    dayMaster,
    tenGods,
    hiddenStems,
    twelveStages,
    dayMasterRoots,
    dayMasterStrength,
    naYin,
    calendar: {
      year,
      month,
      day,
      hour,
      minute,
      timezone: precise?.timezoneId || meta.policy.timezone,
      ...(precise ? { resolvedUtc: precise.resolvedUtc, utcOffsetMinutes: precise.utcOffsetMinutes } : {}),
    },
    ...(precise?.location ? { timePolicyComparison: compareTimePolicies(precise) } : {}),
    meta,
    timeCycles,
    ...(currentTime ? { currentTime } : {}),
  }
}
