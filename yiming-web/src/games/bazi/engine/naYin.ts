import type { FourPillars } from '../types'
import { readSubstantialChartString } from '../../shared/chartString'

const NA_YIN_BY_GANZHI: Record<string, string> = {
  甲子: '海中金', 乙丑: '海中金', 丙寅: '炉中火', 丁卯: '炉中火',
  戊辰: '大林木', 己巳: '大林木', 庚午: '路旁土', 辛未: '路旁土',
  壬申: '剑锋金', 癸酉: '剑锋金', 甲戌: '山头火', 乙亥: '山头火',
  丙子: '涧下水', 丁丑: '涧下水', 戊寅: '城头土', 己卯: '城头土',
  庚辰: '白蜡金', 辛巳: '白蜡金', 壬午: '杨柳木', 癸未: '杨柳木',
  甲申: '泉中水', 乙酉: '泉中水', 丙戌: '屋上土', 丁亥: '屋上土',
  戊子: '霹雳火', 己丑: '霹雳火', 庚寅: '松柏木', 辛卯: '松柏木',
  壬辰: '长流水', 癸巳: '长流水', 甲午: '砂中金', 乙未: '砂中金',
  丙申: '山下火', 丁酉: '山下火', 戊戌: '平地木', 己亥: '平地木',
  庚子: '壁上土', 辛丑: '壁上土', 壬寅: '金箔金', 癸卯: '金箔金',
  甲辰: '覆灯火', 乙巳: '覆灯火', 丙午: '天河水', 丁未: '天河水',
  戊申: '大驿土', 己酉: '大驿土', 庚戌: '钗钏金', 辛亥: '钗钏金',
  壬子: '桑柘木', 癸丑: '桑柘木', 甲寅: '大溪水', 乙卯: '大溪水',
  丙辰: '沙中土', 丁巳: '沙中土', 戊午: '天上火', 己未: '天上火',
  庚申: '石榴木', 辛酉: '石榴木', 壬戌: '大海水', 癸亥: '大海水',
}

export const getNaYin = (ganZhi: string): string => {
  const key = readSubstantialChartString(ganZhi) ?? ''
  if (!key) throw new Error(`Unknown ganZhi for na yin: ${ganZhi}`)
  const value = NA_YIN_BY_GANZHI[key]
  if (!value) throw new Error(`Unknown ganZhi for na yin: ${ganZhi}`)
  return value
}

export type NaYinDerivation = {
  byPillar: {
    year: string
    month: string
    day: string
    hour: string
  }
}

const readPillarNaYin = (pillar: { stem: string; branch: string }): string => {
  const stem = readSubstantialChartString(pillar.stem)
  const branch = readSubstantialChartString(pillar.branch)
  if (!stem || !branch) return ''
  return getNaYin(`${stem}${branch}`)
}

export const deriveNaYinForPillars = (fourPillars: FourPillars): NaYinDerivation => ({
  byPillar: {
    year: readPillarNaYin(fourPillars.year),
    month: readPillarNaYin(fourPillars.month),
    day: readPillarNaYin(fourPillars.day),
    hour: readPillarNaYin(fourPillars.hour),
  },
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳 naYin（{} / byPillar:{} / 空白或仅标点标签）不算有效纳音信号 */
export const hasValidNaYinSignal = (naYin: unknown): boolean => {
  if (!isRecord(naYin)) return false
  const byPillar = isRecord(naYin.byPillar) ? naYin.byPillar : null
  return byPillar
    ? Object.values(byPillar).some((item) => Boolean(readSubstantialChartString(item)))
    : false
}

export const readDayNaYin = (naYin: unknown): string | null => {
  if (!hasValidNaYinSignal(naYin) || !isRecord(naYin) || !isRecord(naYin.byPillar)) {
    return null
  }
  const day = naYin.byPillar.day
  return readSubstantialChartString(day) ?? null
}
