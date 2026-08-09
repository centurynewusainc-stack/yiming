import { getWuxing } from '../../utils/ganzhiUtils'
import { getYaoBranchesForHexagram } from './najia'
import { readSubstantialChartString } from '../shared/chartString'

export type ChangedRelationKind =
  | '变爻回头生'
  | '变爻回头克'
  | '变爻比和'
  | '原爻生变爻'
  | '原爻克变爻'
  | '无关'

export type ChangedLineRelation = {
  yaoPosition: number
  originalBranch: string
  changedBranch: string
  relation: ChangedRelationKind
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

const relationBetween = (originalElement: string, changedElement: string): ChangedRelationKind => {
  if (originalElement === changedElement) return '变爻比和'
  if (GENERATES[changedElement] === originalElement) return '变爻回头生'
  if (CONTROLS[changedElement] === originalElement) return '变爻回头克'
  if (GENERATES[originalElement] === changedElement) return '原爻生变爻'
  if (CONTROLS[originalElement] === changedElement) return '原爻克变爻'
  return '无关'
}

/**
 * 动爻化出变爻后，相对本爻的回头生克（确定性简表）。
 */
export const describeChangedLineRelations = (input: {
  movingLines: number[]
  originalBranches: string[]
  changedBranches: string[]
}): ChangedLineRelation[] => {
  if (input.movingLines.length === 0) return []

  return input.movingLines.flatMap((position) => {
    const originalBranch = readSubstantialChartString(input.originalBranches[position - 1])
    const changedBranch = readSubstantialChartString(input.changedBranches[position - 1])
    if (!originalBranch || !changedBranch) return []
    const originalElement = getWuxing(originalBranch)
    const changedElement = getWuxing(changedBranch)
    if (!originalElement || !changedElement) return []

    return [
      {
        yaoPosition: position,
        originalBranch,
        changedBranch,
        relation: relationBetween(originalElement, changedElement),
      },
    ]
  })
}

export const enrichChangedRelations = (input: {
  movingLines: number[]
  originalHexagramName: string
  changedHexagramName?: string
}): ChangedLineRelation[] | undefined => {
  const originalHexagramName = readSubstantialChartString(input.originalHexagramName)
  const changedHexagramName = readSubstantialChartString(input.changedHexagramName)
  if (!originalHexagramName || !changedHexagramName || input.movingLines.length === 0) {
    return undefined
  }
  try {
    return describeChangedLineRelations({
      movingLines: input.movingLines,
      originalBranches: getYaoBranchesForHexagram(originalHexagramName),
      changedBranches: getYaoBranchesForHexagram(changedHexagramName),
    })
  } catch {
    return undefined
  }
}
