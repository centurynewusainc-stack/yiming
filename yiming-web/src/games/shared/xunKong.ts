/** 日旬空亡地支（启发式，奇门/六爻共用） */
import { readGanZhiParts } from './chartString'

export const XUN_KONG_BRANCHES: Record<string, [string, string]> = {
  甲子: ['戌', '亥'],
  甲戌: ['申', '酉'],
  甲申: ['午', '未'],
  甲午: ['辰', '巳'],
  甲辰: ['寅', '卯'],
  甲寅: ['子', '丑'],
}

const JIAZI = [
  '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
  '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
  '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
  '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
  '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
  '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥',
] as const

const XUN_SHOU_LIST = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'] as const

/** 由日柱推旬首；非法干支返回 undefined（不抛错，供启发式用） */
export const resolveXunShou = (dayGanZhi?: string): string | undefined => {
  const parts = readGanZhiParts(dayGanZhi)
  if (!parts) return undefined
  const index = JIAZI.indexOf(parts.ganZhi as (typeof JIAZI)[number])
  if (index < 0) return undefined
  return XUN_SHOU_LIST[Math.floor(index / 10)]
}

export const getKongBranchesForDay = (dayGanZhi?: string): [string, string] | undefined => {
  const xunShou = resolveXunShou(dayGanZhi)
  if (!xunShou) return undefined
  return XUN_KONG_BRANCHES[xunShou]
}
