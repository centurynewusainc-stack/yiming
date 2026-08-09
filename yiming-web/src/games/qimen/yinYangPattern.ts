import { XUN_KONG_BRANCHES } from '../shared/xunKong'
import { hasSubstantialChartText, readSubstantialChartString } from '../shared/chartString'

/** 洛书宫位对冲（中宫无对宫） */
export const QIMEN_OPPOSITE_PALACE: Record<number, number> = {
  1: 9,
  9: 1,
  2: 8,
  8: 2,
  3: 7,
  7: 3,
  4: 6,
  6: 4,
}

type WuXing = '木' | '火' | '土' | '金' | '水'

/** 八门五行（启发式，供门迫判定） */
export const QIMEN_DOOR_WUXING: Record<string, WuXing> = {
  休门: '水',
  生门: '土',
  伤门: '木',
  杜门: '木',
  景门: '火',
  死门: '土',
  惊门: '金',
  开门: '金',
}

/** 九星五行（启发式，供星迫判定） */
export const QIMEN_STAR_WUXING: Record<string, WuXing> = {
  天蓬: '水',
  天芮: '土',
  天冲: '木',
  天辅: '木',
  天禽: '土',
  天心: '金',
  天柱: '金',
  天任: '土',
  天英: '火',
}

/** 洛书九宫五行 */
export const QIMEN_PALACE_WUXING: Record<number, WuXing> = {
  1: '水',
  2: '土',
  3: '木',
  4: '木',
  5: '土',
  6: '金',
  7: '金',
  8: '土',
  9: '火',
}

const WUXING_KE: Record<WuXing, WuXing> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
}

export type QimenPalaceLite = {
  position?: number
  name?: string
  heavenStem?: string
  earthStem?: string
  door?: string
  star?: string
  isCenter?: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 九宫盘面 → lite：空白/仅标点壳字段视为缺失，避免假宫名/假干/假门星 */
export const toQimenPalaceLites = (palaces: unknown[]): QimenPalaceLite[] =>
  palaces.filter(isRecord).map((palace) => ({
    position: typeof palace.position === 'number' ? palace.position : undefined,
    name: readSubstantialChartString(palace.name),
    heavenStem: readSubstantialChartString(palace.heavenStem),
    earthStem: readSubstantialChartString(palace.earthStem),
    door: readSubstantialChartString(palace.door),
    star: readSubstantialChartString(palace.star),
    isCenter: palace.isCenter === true,
  }))

const readQimenStem = (stem: unknown): string | null =>
  readSubstantialChartString(stem) ?? null

/** 空壳宫位（无 1–9 落宫且无实质宫名）不算伏吟/反吟等格局锚点 */
export const hasValidQimenPalaceAnchor = (palace: QimenPalaceLite): boolean => {
  if (
    typeof palace.position === 'number' &&
    Number.isInteger(palace.position) &&
    palace.position >= 1 &&
    palace.position <= 9
  ) {
    return true
  }
  return Boolean(readSubstantialChartString(palace.name))
}

/** 宫位展示标签：优先实质宫名，否则 1–9 落宫；空白/仅标点壳返回 null */
export const formatQimenPalaceLabel = (palace: QimenPalaceLite): string | null => {
  const name = readSubstantialChartString(palace.name)
  if (name) return name
  if (
    typeof palace.position === 'number' &&
    Number.isInteger(palace.position) &&
    palace.position >= 1 &&
    palace.position <= 9
  ) {
    return `${palace.position}宫`
  }
  return null
}

/** 伏吟等格局与宫位展示共用 */
export const formatQimenFuYinPalaceLabel = formatQimenPalaceLabel

/** 天地盘同宫同干 → 伏吟（须有效落宫/宫名 + 非空白干支） */
export const findQimenFuYinPalace = (
  palaces: QimenPalaceLite[],
): QimenPalaceLite | undefined =>
  palaces.find((palace) => {
    if (palace.isCenter || !hasValidQimenPalaceAnchor(palace)) return false
    const heavenStem = readQimenStem(palace.heavenStem)
    const earthStem = readQimenStem(palace.earthStem)
    return Boolean(heavenStem && earthStem && heavenStem === earthStem)
  })

/**
 * 地盘干飞到对冲宫天盘 → 反吟（启发式，禁止写成必然凶）
 * 例：坎宫地盘「甲」出现在离宫天盘。
 */
export const findQimenFanYinPalace = (
  palaces: QimenPalaceLite[],
): { earthPalace: QimenPalaceLite; heavenPalace: QimenPalaceLite } | undefined => {
  for (const earthPalace of palaces) {
    if (earthPalace.isCenter || typeof earthPalace.position !== 'number') continue
    const earthStem = readQimenStem(earthPalace.earthStem)
    if (!earthStem) continue
    const opposite = QIMEN_OPPOSITE_PALACE[earthPalace.position]
    if (opposite == null) continue
    const heavenPalace = palaces.find((palace) => {
      if (palace.isCenter || palace.position !== opposite) return false
      return readQimenStem(palace.heavenStem) === earthStem
    })
    if (heavenPalace) {
      return { earthPalace, heavenPalace }
    }
  }
  return undefined
}

/** 反吟展示标签：须非空宫名/落宫 + 非空白地盘干；空白壳返回 null */
export const formatQimenFanYinLabel = (
  fanYin: { earthPalace: QimenPalaceLite; heavenPalace: QimenPalaceLite },
): string | null => {
  const stem = readQimenStem(fanYin.earthPalace.earthStem)
  if (!stem) return null
  const earthName = formatQimenPalaceLabel(fanYin.earthPalace)
  const heavenName = formatQimenPalaceLabel(fanYin.heavenPalace)
  if (!earthName || !heavenName) return null
  return `${earthName}地盘${stem}见${heavenName}天盘`
}

export type QimenDoorPressure = {
  palace: QimenPalaceLite
  door: string
  doorElement: WuXing
  palaceElement: WuXing
}

/**
 * 门克宫 → 门迫（启发式；优先值使门落宫，禁止写成必然凶）
 */
export const findQimenDoorPressure = (
  palaces: QimenPalaceLite[],
  options: { dutyDoor?: string; zhiShiPalace?: number } = {},
): QimenDoorPressure | undefined => {
  const dutyDoor = readSubstantialChartString(options.dutyDoor)
  const ranked = [...palaces].sort((left, right) => {
    const leftScore =
      (options.zhiShiPalace != null && left.position === options.zhiShiPalace ? 2 : 0) +
      (dutyDoor && readSubstantialChartString(left.door) === dutyDoor ? 1 : 0)
    const rightScore =
      (options.zhiShiPalace != null && right.position === options.zhiShiPalace ? 2 : 0) +
      (dutyDoor && readSubstantialChartString(right.door) === dutyDoor ? 1 : 0)
    return rightScore - leftScore
  })

  for (const palace of ranked) {
    if (palace.isCenter || typeof palace.position !== 'number') continue
    const door = readSubstantialChartString(palace.door)
    if (!door) continue
    const doorElement = QIMEN_DOOR_WUXING[door]
    const palaceElement = QIMEN_PALACE_WUXING[palace.position]
    if (!doorElement || !palaceElement) continue
    if (WUXING_KE[doorElement] === palaceElement) {
      return { palace, door, doorElement, palaceElement }
    }
  }
  return undefined
}

export type QimenStarPressure = {
  palace: QimenPalaceLite
  star: string
  starElement: WuXing
  palaceElement: WuXing
}

/**
 * 星克宫 → 星迫（启发式；优先值符落宫，禁止写成必然凶）
 */
export const findQimenStarPressure = (
  palaces: QimenPalaceLite[],
  options: { dutyChief?: string; zhiFuPalace?: number } = {},
): QimenStarPressure | undefined => {
  const dutyChief = readSubstantialChartString(options.dutyChief)
  const ranked = [...palaces].sort((left, right) => {
    const leftScore =
      (options.zhiFuPalace != null && left.position === options.zhiFuPalace ? 2 : 0) +
      (dutyChief && readSubstantialChartString(left.star) === dutyChief ? 1 : 0)
    const rightScore =
      (options.zhiFuPalace != null && right.position === options.zhiFuPalace ? 2 : 0) +
      (dutyChief && readSubstantialChartString(right.star) === dutyChief ? 1 : 0)
    return rightScore - leftScore
  })

  for (const palace of ranked) {
    if (palace.isCenter || typeof palace.position !== 'number') continue
    const star = readSubstantialChartString(palace.star)
    if (!star) continue
    const starElement = QIMEN_STAR_WUXING[star]
    const palaceElement = QIMEN_PALACE_WUXING[palace.position]
    if (!starElement || !palaceElement) continue
    if (WUXING_KE[starElement] === palaceElement) {
      return { palace, star, starElement, palaceElement }
    }
  }
  return undefined
}

/** @deprecated 兼容旧导入；请用 XUN_KONG_BRANCHES */
export const QIMEN_XUN_KONG_BRANCHES = XUN_KONG_BRANCHES

export type QimenHourKongWang = {
  xunShou: string
  hourBranch: string
  emptyBranches: [string, string]
}

/**
 * 时支落入日旬空亡 → 时空亡（启发式；禁止写成必然凶或无效）
 */
export const findQimenHourKongWang = (options: {
  xunShou?: string
  hourGanZhi?: string
}): QimenHourKongWang | undefined => {
  const xunShou = readSubstantialChartString(options.xunShou)
  const hourGanZhi = readSubstantialChartString(options.hourGanZhi)
  if (!xunShou || !hourGanZhi || hourGanZhi.length < 2) return undefined
  const emptyBranches = XUN_KONG_BRANCHES[xunShou]
  if (!emptyBranches) return undefined
  const hourBranch = hourGanZhi.charAt(1)
  if (!hasSubstantialChartText(hourBranch) || !emptyBranches.includes(hourBranch)) return undefined
  return { xunShou, hourBranch, emptyBranches }
}

/** 天盘干击刑落宫（启发式简表；禁止写成必然凶） */
export const QIMEN_JI_XING_PALACE: Record<string, number> = {
  戊: 3, // 震
  己: 2, // 坤
  庚: 8, // 艮
  辛: 7, // 兑
  壬: 9, // 离
  癸: 1, // 坎
  乙: 8, // 艮
  丙: 4, // 巽
  丁: 2, // 坤
}

export type QimenJiXing = {
  palace: QimenPalaceLite
  stem: string
}

/**
 * 天盘干临击刑宫 → 击刑（启发式；优先用神宫，禁止写成必然凶）
 */
export const findQimenJiXing = (
  palaces: QimenPalaceLite[],
  options: {
    usefulGodPalace?: number
    zhiShiPalace?: number
    zhiFuPalace?: number
  } = {},
): QimenJiXing | undefined => {
  const ranked = [...palaces].sort((left, right) => {
    const score = (palace: QimenPalaceLite) =>
      (options.usefulGodPalace != null && palace.position === options.usefulGodPalace ? 4 : 0) +
      (options.zhiShiPalace != null && palace.position === options.zhiShiPalace ? 2 : 0) +
      (options.zhiFuPalace != null && palace.position === options.zhiFuPalace ? 1 : 0)
    return score(right) - score(left)
  })

  for (const palace of ranked) {
    if (palace.isCenter || typeof palace.position !== 'number') continue
    const stem = readSubstantialChartString(palace.heavenStem)
    if (!stem) continue
    if (QIMEN_JI_XING_PALACE[stem] !== palace.position) continue
    return { palace, stem }
  }
  return undefined
}

/** 天盘干入墓落宫（木未坤 / 火戌乾 / 金丑艮 / 水土辰巽；启发式；禁止写成必然凶） */
export const QIMEN_RU_MU_PALACE: Record<string, number> = {
  甲: 2, // 坤（未）
  乙: 2,
  丙: 6, // 乾（戌）
  丁: 6,
  戊: 4, // 巽（辰）
  己: 4,
  庚: 8, // 艮（丑）
  辛: 8,
  壬: 4, // 巽（辰）
  癸: 4,
}

export type QimenRuMu = {
  palace: QimenPalaceLite
  stem: string
}

/**
 * 天盘干临入墓宫 → 入墓（启发式；优先用神宫，禁止写成必然困死）
 */
export const findQimenRuMu = (
  palaces: QimenPalaceLite[],
  options: {
    usefulGodPalace?: number
    zhiShiPalace?: number
    zhiFuPalace?: number
  } = {},
): QimenRuMu | undefined => {
  const ranked = [...palaces].sort((left, right) => {
    const score = (palace: QimenPalaceLite) =>
      (options.usefulGodPalace != null && palace.position === options.usefulGodPalace ? 4 : 0) +
      (options.zhiShiPalace != null && palace.position === options.zhiShiPalace ? 2 : 0) +
      (options.zhiFuPalace != null && palace.position === options.zhiFuPalace ? 1 : 0)
    return score(right) - score(left)
  })

  for (const palace of ranked) {
    if (palace.isCenter || typeof palace.position !== 'number') continue
    const stem = readSubstantialChartString(palace.heavenStem)
    if (!stem) continue
    if (QIMEN_RU_MU_PALACE[stem] !== palace.position) continue
    return { palace, stem }
  }
  return undefined
}
