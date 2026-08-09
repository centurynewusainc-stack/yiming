/**
 * 时家奇门飞宫（转盘法 v1）
 * - 地盘：按局数阳顺阴逆布九仪
 * - 天盘：旬首仪转到时干宫
 * - 星门神：值符随时干，值使按旬首支→时支步数飞宫
 */

import { readGanZhiParts, readSubstantialChartString } from '../shared/chartString'

export const YANG_FLY_PATH = [1, 8, 3, 4, 9, 2, 7, 6, 5] as const
export const EIGHT_FLY_PATH_YANG = [1, 8, 3, 4, 9, 2, 7, 6] as const
export const EIGHT_FLY_PATH_YIN = [1, 6, 7, 2, 9, 4, 3, 8] as const

const QIYI = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'] as const

const XUN_SHOU_TO_STEM: Record<string, string> = {
  甲子: '戊',
  甲戌: '己',
  甲申: '庚',
  甲午: '辛',
  甲辰: '壬',
  甲寅: '癸',
}

const XUN_SHOU_TO_DOOR: Record<string, string> = {
  甲子: '休门',
  甲戌: '死门',
  甲申: '伤门',
  甲午: '杜门',
  甲辰: '开门',
  甲寅: '惊门',
}

const NINE_STARS = ['天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'] as const
const EIGHT_DOORS = ['休门', '死门', '伤门', '杜门', '中门', '开门', '惊门', '生门', '景门'] as const
const EIGHT_DEITIES = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'] as const

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

export type EscapeType = 'yang' | 'yin'
export type PalaceMap = Record<number, string>

const pathIndex = (palace: number): number => {
  const index = YANG_FLY_PATH.indexOf(palace as (typeof YANG_FLY_PATH)[number])
  if (index < 0) throw new Error(`Invalid palace: ${palace}`)
  return index
}

/** 从局数宫起，阳顺阴逆得到九宫顺序 */
export const orderedPalacesFromBureau = (bureauNumber: number, escapeType: EscapeType): number[] => {
  if (bureauNumber < 1 || bureauNumber > 9) throw new Error(`Invalid bureau: ${bureauNumber}`)
  const startIdx = pathIndex(bureauNumber)
  const ordered: number[] = []
  for (let i = 0; i < 9; i += 1) {
    const idx = escapeType === 'yang' ? (startIdx + i) % 9 : (startIdx - i + 9) % 9
    ordered.push(YANG_FLY_PATH[idx])
  }
  return ordered
}

export const buildEarthPlate = (bureauNumber: number, escapeType: EscapeType): PalaceMap => {
  const ordered = orderedPalacesFromBureau(bureauNumber, escapeType)
  const earth: PalaceMap = {}
  for (let i = 0; i < 9; i += 1) {
    earth[ordered[i]] = QIYI[i]
  }
  return earth
}

const findPalaceByStem = (plate: PalaceMap, stem: string): number => {
  const normalized = readSubstantialChartString(stem)
  if (!normalized) throw new Error(`Stem not found on plate: ${stem}`)
  const entry = Object.entries(plate).find(([, value]) => value === normalized)
  if (!entry) throw new Error(`Stem not found on plate: ${stem}`)
  return Number(entry[0])
}

export const getDutyDoorByXunShou = (xunShou: string): string => {
  const normalized = readSubstantialChartString(xunShou)
  const door = normalized ? XUN_SHOU_TO_DOOR[normalized] : undefined
  if (!door) throw new Error(`Invalid xun shou: ${xunShou}`)
  return door
}

export const getXunShouStem = (xunShou: string): string => {
  const normalized = readSubstantialChartString(xunShou)
  const stem = normalized ? XUN_SHOU_TO_STEM[normalized] : undefined
  if (!stem) throw new Error(`Invalid xun shou: ${xunShou}`)
  return stem
}

/**
 * 天盘：把地盘整体旋转，使旬首仪从原宫转到时干所在宫。
 * 时干为甲时，用旬首仪代替。
 */
export const buildHeavenPlate = (earth: PalaceMap, xunShou: string, hourStem: string): PalaceMap => {
  const normalizedStem = readSubstantialChartString(hourStem)
  if (!normalizedStem) throw new Error(`Invalid hour stem: ${hourStem}`)
  const xunStem = getXunShouStem(xunShou)
  const targetStem = normalizedStem === '甲' ? xunStem : normalizedStem
  const zhiFuYuan = findPalaceByStem(earth, xunStem)
  const shiGanGong = findPalaceByStem(earth, targetStem)

  const fromIdx = pathIndex(zhiFuYuan)
  const toIdx = pathIndex(shiGanGong)
  const offset = (toIdx - fromIdx + 9) % 9

  const heaven: PalaceMap = {}
  for (const palace of YANG_FLY_PATH) {
    const srcIdx = (pathIndex(palace) - offset + 9) % 9
    heaven[palace] = earth[YANG_FLY_PATH[srcIdx]]
  }
  return heaven
}

const flySequence = (
  startPalace: number,
  items: readonly string[],
  escapeType: EscapeType,
  options?: { skipCenter?: boolean },
): PalaceMap => {
  const startIdx = pathIndex(startPalace)
  const result: PalaceMap = {}
  let itemIndex = 0

  for (let step = 0; step < 9 && itemIndex < items.length; step += 1) {
    const idx = escapeType === 'yang' ? (startIdx + step) % 9 : (startIdx - step + 9) % 9
    const palace = YANG_FLY_PATH[idx]
    if (options?.skipCenter && palace === 5) {
      result[5] = ''
      continue
    }
    result[palace] = items[itemIndex]
    itemIndex += 1
  }

  if (result[5] === undefined) result[5] = options?.skipCenter ? '' : result[5]
  return result
}

export const getZhiFuPalace = (earth: PalaceMap, xunShou: string, hourStem: string): number => {
  const normalizedStem = readSubstantialChartString(hourStem)
  if (!normalizedStem) throw new Error(`Invalid hour stem: ${hourStem}`)
  const xunStem = getXunShouStem(xunShou)
  const targetStem = normalizedStem === '甲' ? xunStem : normalizedStem
  return findPalaceByStem(earth, targetStem)
}

export const getZhiShiPalace = (
  zhiFuYuanPalace: number,
  xunBranch: string,
  hourBranch: string,
  escapeType: EscapeType,
): number => {
  const startBranch = readSubstantialChartString(xunBranch)
  const endBranch = readSubstantialChartString(hourBranch)
  const start = startBranch ? BRANCHES.indexOf(startBranch as (typeof BRANCHES)[number]) : -1
  const end = endBranch ? BRANCHES.indexOf(endBranch as (typeof BRANCHES)[number]) : -1
  if (start < 0 || end < 0) throw new Error(`Invalid branch: ${xunBranch}/${hourBranch}`)
  const steps = (end - start + 12) % 12

  const eightPath = escapeType === 'yang' ? [...EIGHT_FLY_PATH_YANG] : [...EIGHT_FLY_PATH_YIN]

  // 将原宫对齐到八宫路径
  const originInEight = eightPath.indexOf(zhiFuYuanPalace as (typeof EIGHT_FLY_PATH_YANG)[number])
  if (originInEight < 0) {
    // 原宫在五：寄坤二（阳）/艮八（阴）再飞
    const host = escapeType === 'yang' ? 2 : 8
    const hostIdx = eightPath.indexOf(host)
    return eightPath[(hostIdx + steps) % eightPath.length]
  }

  return eightPath[(originInEight + steps) % eightPath.length]
}

export const flyStars = (
  earth: PalaceMap,
  xunShou: string,
  hourStem: string,
  dutyChief: string,
  escapeType: EscapeType,
): PalaceMap => {
  const chief = readSubstantialChartString(dutyChief)
  if (!chief) throw new Error(`Invalid duty chief: ${dutyChief}`)
  const zhiFuPalace = getZhiFuPalace(earth, xunShou, hourStem)
  const chiefIndex = NINE_STARS.indexOf(chief as (typeof NINE_STARS)[number])
  if (chiefIndex < 0) throw new Error(`Invalid duty chief: ${dutyChief}`)
  const rotated = [...NINE_STARS.slice(chiefIndex), ...NINE_STARS.slice(0, chiefIndex)]
  return flySequence(zhiFuPalace, rotated, escapeType)
}

export const flyDoors = (
  zhiFuYuanPalace: number,
  xunBranch: string,
  hourBranch: string,
  dutyDoor: string,
  escapeType: EscapeType,
): PalaceMap => {
  const door = readSubstantialChartString(dutyDoor)
  if (!door) throw new Error(`Invalid duty door: ${dutyDoor}`)
  const zhiShiPalace = getZhiShiPalace(zhiFuYuanPalace, xunBranch, hourBranch, escapeType)
  const doorIndex = EIGHT_DOORS.indexOf(door as (typeof EIGHT_DOORS)[number])
  if (doorIndex < 0) throw new Error(`Invalid duty door: ${dutyDoor}`)

  // 八门不含「中门」环飞时：休死伤杜开惊生景；中五放中门
  const rotatingDoors = EIGHT_DOORS.filter((d) => d !== '中门')
  const startDoorIdx = rotatingDoors.indexOf(door as (typeof rotatingDoors)[number])
  const orderedDoors =
    startDoorIdx >= 0
      ? [...rotatingDoors.slice(startDoorIdx), ...rotatingDoors.slice(0, startDoorIdx)]
      : rotatingDoors

  const eightPath = escapeType === 'yang' ? [...EIGHT_FLY_PATH_YANG] : [...EIGHT_FLY_PATH_YIN]

  const startIdx = eightPath.indexOf(zhiShiPalace as (typeof EIGHT_FLY_PATH_YANG)[number])
  const doors: PalaceMap = { 5: '中门' }
  for (let i = 0; i < eightPath.length; i += 1) {
    const palace = eightPath[(startIdx + i) % eightPath.length]
    doors[palace] = orderedDoors[i]
  }
  return doors
}

export const flyDeities = (zhiFuPalace: number, escapeType: EscapeType): PalaceMap => {
  const eightPath = escapeType === 'yang' ? [...EIGHT_FLY_PATH_YANG] : [...EIGHT_FLY_PATH_YIN]

  // 若值符在中五，寄坤二/艮八起神
  let startPalace = zhiFuPalace
  if (startPalace === 5) startPalace = escapeType === 'yang' ? 2 : 8

  const startIdx = eightPath.indexOf(startPalace as (typeof EIGHT_FLY_PATH_YANG)[number])
  const deities: PalaceMap = { 5: '' }
  for (let i = 0; i < eightPath.length; i += 1) {
    const palace = eightPath[(startIdx + i) % eightPath.length]
    deities[palace] = EIGHT_DEITIES[i]
  }
  return deities
}

export const composePalaceContents = (input: {
  bureauNumber: number
  escapeType: EscapeType
  xunShou: string
  hourStem: string
  hourBranch: string
  dutyChief: string
}): {
  earth: PalaceMap
  heaven: PalaceMap
  stars: PalaceMap
  doors: PalaceMap
  deities: PalaceMap
  zhiFuPalace: number
  zhiShiPalace: number
  dutyDoor: string
} => {
  const xunParts = readGanZhiParts(input.xunShou)
  const hourStem = readSubstantialChartString(input.hourStem)
  const hourBranch = readSubstantialChartString(input.hourBranch)
  const dutyChief = readSubstantialChartString(input.dutyChief)
  if (!xunParts || !hourStem || !hourBranch || !dutyChief) {
    throw new Error(
      `Invalid qimen fly inputs: xunShou=${input.xunShou} hour=${input.hourStem}${input.hourBranch} dutyChief=${input.dutyChief}`,
    )
  }
  const xunShou = xunParts.ganZhi
  const xunBranch = xunParts.branch

  const earth = buildEarthPlate(input.bureauNumber, input.escapeType)
  const heaven = buildHeavenPlate(earth, xunShou, hourStem)
  const dutyDoor = getDutyDoorByXunShou(xunShou)
  const xunStem = getXunShouStem(xunShou)
  const zhiFuYuan = findPalaceByStem(earth, xunStem)
  const zhiFuPalace = getZhiFuPalace(earth, xunShou, hourStem)
  const zhiShiPalace = getZhiShiPalace(zhiFuYuan, xunBranch, hourBranch, input.escapeType)
  const stars = flyStars(earth, xunShou, hourStem, dutyChief, input.escapeType)
  const doors = flyDoors(zhiFuYuan, xunBranch, hourBranch, dutyDoor, input.escapeType)
  const deities = flyDeities(zhiFuPalace, input.escapeType)

  return { earth, heaven, stars, doors, deities, zhiFuPalace, zhiShiPalace, dutyDoor }
}
