import { Solar } from 'lunar-javascript'
import { getDutyDoorByXunShou } from './palaceFly'
import { readSubstantialChartString } from '../shared/chartString'

const JIAZI = [
  '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
  '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
  '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
  '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
  '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
  '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥',
] as const

const XUN_SHOU_LIST = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'] as const

/** 旬首 -> 值符九星（戊己庚辛壬癸对应） */
const XUN_SHOU_TO_CHIEF: Record<string, string> = {
  甲子: '天蓬',
  甲戌: '天芮',
  甲申: '天冲',
  甲午: '天辅',
  甲辰: '天禽',
  甲寅: '天心',
}

/** 阳遁：冬至后各“节”对应上中下元局数 */
const YANG_JIE_BUREAUS: Record<string, [number, number, number]> = {
  冬至: [1, 7, 4],
  小寒: [2, 8, 5],
  大寒: [3, 9, 6],
  立春: [4, 1, 7],
  惊蛰: [5, 2, 8],
  清明: [6, 3, 9],
  立夏: [7, 4, 1],
  芒种: [8, 5, 2],
}

/** 阴遁：夏至后各“节”对应上中下元局数 */
const YIN_JIE_BUREAUS: Record<string, [number, number, number]> = {
  夏至: [9, 3, 6],
  小暑: [8, 2, 5],
  大暑: [7, 1, 4],
  立秋: [6, 9, 3],
  白露: [5, 8, 2],
  寒露: [4, 7, 1],
  立冬: [3, 6, 9],
  大雪: [2, 5, 8],
}

const JIE_NAMES = new Set([
  ...Object.keys(YANG_JIE_BUREAUS),
  ...Object.keys(YIN_JIE_BUREAUS),
  '雨水',
  '春分',
  '谷雨',
  '小满',
  '处暑',
  '秋分',
  '霜降',
  '小雪',
])

export const getXunShou = (dayGanZhi: string): string => {
  const normalized = readSubstantialChartString(dayGanZhi)
  const index = normalized ? JIAZI.indexOf(normalized as (typeof JIAZI)[number]) : -1
  if (index < 0) throw new Error(`Invalid day ganZhi: ${dayGanZhi}`)
  return XUN_SHOU_LIST[Math.floor(index / 10)]
}

export const getDutyChiefByDayGanZhi = (dayGanZhi: string): string => {
  const xunShou = getXunShou(dayGanZhi)
  return XUN_SHOU_TO_CHIEF[xunShou]
}

/** 值使八门由旬首决定（与值符星配对），落宫另按时辰飞布 */
export const getDutyDoorByDayGanZhi = (dayGanZhi: string): string => {
  return getDutyDoorByXunShou(getXunShou(dayGanZhi))
}

/** @deprecated 保留兼容；新逻辑请用 getDutyDoorByDayGanZhi */
export const getDutyDoorByHourBranch = (hourBranch: string): string => {
  const fallback: Record<string, string> = {
    子: '休门',
    丑: '死门',
    寅: '伤门',
    卯: '杜门',
    辰: '中门',
    巳: '开门',
    午: '惊门',
    未: '生门',
    申: '景门',
    酉: '死门',
    戌: '惊门',
    亥: '休门',
  }
  const normalized = readSubstantialChartString(hourBranch)
  const door = normalized ? fallback[normalized] : undefined
  if (!door) throw new Error(`Invalid hour branch: ${hourBranch}`)
  return door
}

const yuanIndexFromDaysSinceJie = (daysSinceJie: number): 0 | 1 | 2 => {
  const safe = Math.max(0, daysSinceJie)
  return Math.floor(safe / 5) % 3 as 0 | 1 | 2
}

const findPreviousJie = (date: Date): { name: string; solarDate: Date } => {
  let cursor = Solar.fromYmdHms(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    0,
  ).getLunar()

  for (let i = 0; i < 36; i += 1) {
    const prev = cursor.getPrevJieQi(true)
    const name = prev.getName()
    if (JIE_NAMES.has(name) && (YANG_JIE_BUREAUS[name] || YIN_JIE_BUREAUS[name])) {
      const solar = prev.getSolar()
      return {
        name,
        solarDate: new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay(), 0, 0, 0),
      }
    }
    cursor = prev.getSolar().getLunar()
  }

  const fallbackName = date.getMonth() + 1 >= 6 ? '夏至' : '冬至'
  return { name: fallbackName, solarDate: new Date(date.getFullYear(), date.getMonth(), 1) }
}

export const getBureauNumber = (
  date: Date,
  escapeType: 'yang' | 'yin',
  _dayGanZhi?: string,
): number => {
  void _dayGanZhi
  const jie = findPreviousJie(date)
  const table = escapeType === 'yang' ? YANG_JIE_BUREAUS : YIN_JIE_BUREAUS
  const triple = table[jie.name] ?? (escapeType === 'yang' ? YANG_JIE_BUREAUS['冬至'] : YIN_JIE_BUREAUS['夏至'])
  const days = Math.floor((date.getTime() - jie.solarDate.getTime()) / 86_400_000)
  const yuan = yuanIndexFromDaysSinceJie(days)
  return triple[yuan]
}
