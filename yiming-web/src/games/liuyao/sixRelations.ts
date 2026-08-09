import { getWuxing } from '../../utils/ganzhiUtils'
import { readSubstantialChartString } from '../shared/chartString'

export type SixRelationName = '兄弟' | '子孙' | '妻财' | '官鬼' | '父母'

const GENERATES: Record<string, string> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
}

const CONTROLS: Record<string, string> = {
  木: '土',
  火: '金',
  土: '水',
  金: '木',
  水: '火',
}

/**
 * 以日辰地支为“我”，推六亲。
 */
export const getSixRelation = (selfBranch: string, otherBranch: string): SixRelationName => {
  const self = readSubstantialChartString(selfBranch)
  const other = readSubstantialChartString(otherBranch)
  if (!self || !other) {
    throw new Error(`Invalid branch for six relation: ${selfBranch}/${otherBranch}`)
  }

  const selfElement = getWuxing(self)
  const otherElement = getWuxing(other)

  if (!selfElement || !otherElement) {
    throw new Error(`Invalid branch for six relation: ${selfBranch}/${otherBranch}`)
  }

  if (selfElement === otherElement) return '兄弟'
  if (GENERATES[selfElement] === otherElement) return '子孙'
  if (CONTROLS[selfElement] === otherElement) return '妻财'
  if (CONTROLS[otherElement] === selfElement) return '官鬼'
  if (GENERATES[otherElement] === selfElement) return '父母'

  throw new Error(`Unable to derive six relation: ${selfBranch}/${otherBranch}`)
}

export const deriveSixRelationsForBranches = (
  dayBranch: string,
  yaoBranches: string[],
): SixRelationName[] => {
  const day = readSubstantialChartString(dayBranch)
  if (!day) {
    throw new Error(`Invalid day branch for six relations: ${dayBranch}`)
  }
  return yaoBranches.map((branch) => getSixRelation(day, branch))
}

/** 与 reportTemplate / 知识选题对齐：至少一条实质六亲标签（拒空白/仅标点） */
export const hasValidSixRelationStrings = (items: unknown): boolean =>
  Array.isArray(items) && items.some((item) => Boolean(readSubstantialChartString(item)))
