import { Solar } from 'lunar-javascript'
import type { BaziCivilInput, BaziGender } from '../engine/types'
import type { DestinyTimePolicy } from '../../../types/destinyTime'
import type { BaziDaYun, BaziLiuNian, BaziLiuYue, BaziTimeCycles, BaziTransit } from './types'

export const BAZI_TIME_POLICY: DestinyTimePolicy = {
  version: 'bazi-time-v1',
  timezone: 'Asia/Shanghai',
  trueSolarTime: false,
  dayBoundary: 'late-zi-23',
  yearBoundary: 'lichun',
  monthBoundary: 'solar-term',
  ageConvention: 'nominal',
  yunSect: 1,
}

type LiuYueLike = {
  getIndex: () => number
  getMonthInChinese: () => string
  getGanZhi: () => string
  getXun: () => string
  getXunKong: () => string
}
type LiuNianLike = {
  getIndex: () => number
  getYear: () => number
  getAge: () => number
  getGanZhi: () => string
  getXun: () => string
  getXunKong: () => string
  getLiuYue: () => LiuYueLike[]
}
type DaYunLike = {
  getIndex: () => number
  getGanZhi: () => string
  getStartYear: () => number
  getEndYear: () => number
  getStartAge: () => number
  getEndAge: () => number
  getLiuNian: (count?: number) => LiuNianLike[]
}
type YunLike = {
  isForward: () => boolean
  getStartYear: () => number
  getStartMonth: () => number
  getStartDay: () => number
  getStartHour: () => number
  getStartSolar: () => { toYmdHms: () => string }
  getDaYun: (count?: number) => DaYunLike[]
}
type EightCharWithYun = { setSect: (sect: number) => void; getYun: (gender: number, sect: number) => YunLike }

const toLiuYue = (month: LiuYueLike): BaziLiuYue => ({
  index: month.getIndex(),
  monthLabel: month.getMonthInChinese(),
  ganZhi: month.getGanZhi(),
  xun: month.getXun(),
  xunKong: month.getXunKong(),
})

const toLiuNian = (year: LiuNianLike, includeMonths: boolean): BaziLiuNian => ({
  index: year.getIndex(),
  year: year.getYear(),
  nominalAge: year.getAge(),
  ganZhi: year.getGanZhi(),
  xun: year.getXun(),
  xunKong: year.getXunKong(),
  months: includeMonths ? year.getLiuYue().map(toLiuYue) : [],
})

const toDaYun = (period: DaYunLike, includeMonths: boolean): BaziDaYun => {
  const years = Math.max(0, period.getEndYear() - period.getStartYear() + 1)
  return {
    index: period.getIndex(),
    ganZhi: period.getGanZhi() || '童限',
    startYear: period.getStartYear(),
    endYear: period.getEndYear(),
    startNominalAge: period.getStartAge(),
    endNominalAge: period.getEndAge(),
    years: period.getLiuNian(years).map((year) => toLiuNian(year, includeMonths)),
  }
}

export const calculateBaziTimeCycles = (
  input: BaziCivilInput,
  gender: BaziGender,
  daYunCount = 10,
  includeMonths = false,
): BaziTimeCycles => {
  const solar = Solar.fromYmdHms(input.year, input.month, input.day, input.hour, input.minute ?? 0, 0)
  const eightChar = solar.getLunar().getEightChar() as unknown as EightCharWithYun
  eightChar.setSect(1)
  const yun = eightChar.getYun(gender === '男' ? 1 : 0, BAZI_TIME_POLICY.yunSect) as YunLike
  const periods = yun.getDaYun(Math.max(1, daYunCount) + 1).map((period) => toDaYun(period, includeMonths))
  return {
    policy: BAZI_TIME_POLICY,
    forward: yun.isForward(),
    startOffset: {
      years: yun.getStartYear(),
      months: yun.getStartMonth(),
      days: yun.getStartDay(),
      hours: yun.getStartHour(),
    },
    startSolar: yun.getStartSolar().toYmdHms(),
    childLimit: periods.find((period) => period.index === 0) ?? null,
    daYun: periods.filter((period) => period.index > 0).slice(0, daYunCount),
    generatedAt: Date.now(),
  }
}

export const calculateBaziTransit = (input: BaziCivilInput): BaziTransit => {
  const minute = input.minute ?? 0
  const solar = Solar.fromYmdHms(input.year, input.month, input.day, input.hour, minute, 0)
  const eightChar = solar.getLunar().getEightChar()
  eightChar.setSect(1)
  return {
    civil: { ...input, minute },
    yearGanZhi: eightChar.getYear(),
    monthGanZhi: eightChar.getMonth(),
    dayGanZhi: eightChar.getDay(),
    hourGanZhi: eightChar.getTime(),
    policyVersion: BAZI_TIME_POLICY.version,
  }
}

export const calculateCurrentBaziTransit = (now = new Date()): BaziTransit => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BAZI_TIME_POLICY.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const read = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value ?? 0)
  return calculateBaziTransit({
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
  })
}

export const findBaziYearCycle = (cycles: BaziTimeCycles, year: number): { daYun: BaziDaYun; liuNian: BaziLiuNian } | null => {
  const candidates = [...(cycles.childLimit ? [cycles.childLimit] : []), ...cycles.daYun]
  for (const daYun of candidates) {
    const liuNian = daYun.years.find((item) => item.year === year)
    if (liuNian) return { daYun, liuNian }
  }
  return null
}
