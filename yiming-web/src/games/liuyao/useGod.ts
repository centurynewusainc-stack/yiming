import type { SixRelationName } from './sixRelations'
import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳 useGod（{} / 空白或仅标点 relation / 空 yaoPositions）不算有效用神信号 */
export const hasValidUseGodSignal = (useGod: unknown): boolean => {
  if (!isRecord(useGod)) return false
  const { relation, yaoPositions } = useGod
  if (!readSubstantialChartString(relation)) return false
  if (!Array.isArray(yaoPositions) || yaoPositions.length === 0) return false
  return yaoPositions.every((item) => typeof item === 'number')
}

export type UseGodResult = {
  relation: SixRelationName | '世爻'
  yaoPositions: number[]
  rule: 'category-map-v1' | 'category-map-v1-world-fallback' | 'category-map-v1-world-default'
  note?: string
}

const CATEGORY_TO_RELATION: Record<string, SixRelationName> = {
  career: '官鬼',
  work: '官鬼',
  official: '官鬼',
  exam: '官鬼',
  wealth: '妻财',
  money: '妻财',
  business: '妻财',
  relationship: '妻财',
  love: '妻财',
  marriage: '妻财',
  health: '官鬼',
  family: '父母',
  house: '父母',
  education: '父母',
  lawsuit: '官鬼',
  dream: '父母',
  fortune: '官鬼',
}

/**
 * 按事项类别选取用神六亲；卦中有该六亲则标爻位，否则回退世爻。
 */
export const selectUseGod = (input: {
  category?: string
  worldYao: number
  responseYao: number
  sixRelations?: SixRelationName[]
}): UseGodResult => {
  const key = (input.category ?? '').trim().toLowerCase()
  const relation = CATEGORY_TO_RELATION[key]

  if (!relation) {
    return {
      relation: '世爻',
      yaoPositions: [input.worldYao],
      rule: 'category-map-v1-world-default',
    }
  }

  const positions =
    input.sixRelations
      ?.map((item, index) => (item === relation ? index + 1 : -1))
      .filter((position) => position > 0) ?? []

  if (positions.length > 0) {
    return {
      relation,
      yaoPositions: positions,
      rule: 'category-map-v1',
    }
  }

  return {
    relation,
    yaoPositions: [input.worldYao],
    rule: 'category-map-v1-world-fallback',
    note: `卦中未见${relation}，暂以世爻为用神参照`,
  }
}
