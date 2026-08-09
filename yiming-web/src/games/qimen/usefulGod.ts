import { readSubstantialChartString } from '../shared/chartString'

export type UsefulGodPalaceHint = {
  method: 'qimen-useful-god-v1'
  relationHint: string
  palacePosition: number
  direction: string
  note: string
}

export type QimenUsefulGodLite = {
  relationHint: string
  palacePosition: number
  direction: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳落宫（非 1–9 整数）不算有效用神宫落点 */
export const hasValidQimenUsefulGodPalacePosition = (position: unknown): boolean =>
  typeof position === 'number' && Number.isInteger(position) && position >= 1 && position <= 9

/** 空壳 usefulGod（{} / 空白或仅标点 relationHint·direction / 非法落宫）不算有效用神宫信号 */
export const hasValidQimenUsefulGodSignal = (usefulGod: unknown): boolean => {
  if (!isRecord(usefulGod)) return false
  const { relationHint, palacePosition, direction } = usefulGod
  return (
    Boolean(readSubstantialChartString(relationHint)) &&
    hasValidQimenUsefulGodPalacePosition(palacePosition) &&
    Boolean(readSubstantialChartString(direction))
  )
}

export const readQimenUsefulGod = (usefulGod: unknown): QimenUsefulGodLite | null => {
  if (!hasValidQimenUsefulGodSignal(usefulGod) || !isRecord(usefulGod)) return null
  const relationHint = readSubstantialChartString(usefulGod.relationHint)
  const direction = readSubstantialChartString(usefulGod.direction)
  if (!relationHint || !direction) return null
  return {
    relationHint,
    palacePosition: usefulGod.palacePosition as number,
    direction,
  }
}

/** 空壳 palaces（[] / [{}] / 无 position 且无实质干支）不算有效宫位信号 */
export const hasValidQimenPalacesSignal = (palaces: unknown): boolean =>
  Array.isArray(palaces) &&
  palaces.some((palace) => {
    if (!isRecord(palace)) return false
    if (typeof palace.position === 'number') return true
    return Boolean(
      readSubstantialChartString(palace.heavenStem) && readSubstantialChartString(palace.earthStem),
    )
  })

type PalaceLite = {
  position: number
  door: string
  direction: string
}

const CATEGORY_TO_DOOR: Record<string, string> = {
  career: '开门',
  work: '开门',
  wealth: '生门',
  money: '生门',
  business: '生门',
  relationship: '休门',
  love: '休门',
  marriage: '休门',
  family: '休门',
  health: '生门',
  fortune: '开门',
}

const CATEGORY_LABEL: Record<string, string> = {
  career: '事业',
  work: '事业',
  wealth: '财运',
  money: '财运',
  business: '财运',
  relationship: '关系',
  love: '关系',
  marriage: '关系',
  family: '家庭',
  health: '健康',
  fortune: '综合',
}

/**
 * 按事项类别选取用神门象所在宫（启发式 v1，非每日运势）。
 */
export const suggestUsefulGodPalace = (input: {
  category?: string
  dutyDoor?: string
  palaces: PalaceLite[]
}): UsefulGodPalaceHint | null => {
  if (!input.palaces.length) return null

  const key = (input.category ?? '').trim().toLowerCase()
  const preferredDoor = CATEGORY_TO_DOOR[key] ?? input.dutyDoor
  if (!preferredDoor) return null

  const hit =
    input.palaces.find((palace) => palace.door === preferredDoor) ??
    (input.dutyDoor ? input.palaces.find((palace) => palace.door === input.dutyDoor) : undefined)

  if (!hit) return null

  const label = CATEGORY_LABEL[key] ?? '当前'

  return {
    method: 'qimen-useful-god-v1',
    relationHint: hit.door,
    palacePosition: hit.position,
    direction: hit.direction,
    note:
      preferredDoor === hit.door
        ? `${label}议题优先观察${hit.door}所在宫位`
        : `未见类别对应门象，回退观察值使${hit.door}所在宫位`,
  }
}
