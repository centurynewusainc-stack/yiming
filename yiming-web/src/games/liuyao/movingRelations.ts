import { getWuxing } from '../../utils/ganzhiUtils'
import { readSubstantialChartString } from '../shared/chartString'

export type MovingRelationKind =
  | '动爻生日辰'
  | '日辰生动爻'
  | '动爻克日辰'
  | '日辰克动爻'
  | '比和'
  | '无关'

export type MovingLineRelation = {
  yaoPosition: number
  yaoBranch: string
  dayBranch: string
  relation: MovingRelationKind
}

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

const relationBetween = (yaoElement: string, dayElement: string): MovingRelationKind => {
  if (yaoElement === dayElement) return '比和'
  if (GENERATES[yaoElement] === dayElement) return '动爻生日辰'
  if (GENERATES[dayElement] === yaoElement) return '日辰生动爻'
  if (CONTROLS[yaoElement] === dayElement) return '动爻克日辰'
  if (CONTROLS[dayElement] === yaoElement) return '日辰克动爻'
  return '无关'
}

/**
 * 动爻与日辰的五行生克简表（确定性，供报告/AI 引用）。
 */
export const describeMovingLineRelations = (input: {
  movingLines: number[]
  yaoBranches: string[]
  dayBranch: string
}): MovingLineRelation[] => {
  const dayBranch = readSubstantialChartString(input.dayBranch)
  if (!dayBranch || input.movingLines.length === 0) return []

  return input.movingLines.flatMap((position) => {
    const yaoBranch = readSubstantialChartString(input.yaoBranches[position - 1])
    if (!yaoBranch) return []
    const yaoElement = getWuxing(yaoBranch)
    const dayElement = getWuxing(dayBranch)
    if (!yaoElement || !dayElement) return []

    return [
      {
        yaoPosition: position,
        yaoBranch,
        dayBranch,
        relation: relationBetween(yaoElement, dayElement),
      },
    ]
  })
}
