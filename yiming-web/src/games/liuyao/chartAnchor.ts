import { hasValidLineRelationItems } from './lineRelationItems'
import { hasValidSixRelationStrings } from './sixRelations'
import { hasValidSixSpiritStrings } from './sixSpirits'
import { hasValidUseGodSignal } from './useGod'
import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const hasValidYaoPosition = (value: unknown): boolean =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6

/** 与 reportTemplate.readYingQi 对齐：须有实质 primaryWindow + reasons */
const hasValidYingQi = (divinationData: Record<string, unknown>): boolean => {
  if (!isRecord(divinationData.yingQi)) return false
  const { primaryWindow, reasons } = divinationData.yingQi
  if (!readSubstantialChartString(primaryWindow)) return false
  if (!Array.isArray(reasons) || reasons.length === 0) return false
  return reasons.every((item) => Boolean(readSubstantialChartString(item)))
}

const hasSixRelationsOrSpiritsSignal = (divinationData: Record<string, unknown>): boolean =>
  hasValidSixRelationStrings(divinationData.sixRelations) ||
  hasValidSixSpiritStrings(divinationData.sixSpirits)

const hasMovingSignal = (divinationData: Record<string, unknown>): boolean =>
  (Array.isArray(divinationData.movingLines) && divinationData.movingLines.length > 0) ||
  hasValidLineRelationItems(divinationData.movingRelations) ||
  hasValidLineRelationItems(divinationData.changedRelations)

const hasOriginalHexagramSignal = (divinationData: Record<string, unknown>): boolean => {
  if (!isRecord(divinationData.originalHexagram)) return false
  return Boolean(readSubstantialChartString(divinationData.originalHexagram.name))
}

/** 空壳六爻盘（无世应/用神/六亲/动变/应期/卦名等有效信号）不算有效盘面，不注入知识选题 */
export const hasValidLiuyaoChartSignal = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return false
  if (hasValidUseGodSignal(divinationData.useGod)) return true
  if (hasSixRelationsOrSpiritsSignal(divinationData)) return true
  if (hasMovingSignal(divinationData)) return true
  if (hasValidYingQi(divinationData)) return true
  if (hasValidYaoPosition(divinationData.worldYao) || hasValidYaoPosition(divinationData.responseYao)) {
    return true
  }
  if (
    Array.isArray(divinationData.yaoBranches) &&
    divinationData.yaoBranches.some((item) => Boolean(readSubstantialChartString(item)))
  ) {
    return true
  }
  if (
    readSubstantialChartString(divinationData.dayGanZhi) ||
    readSubstantialChartString(divinationData.monthBranch) ||
    readSubstantialChartString(divinationData.dayBranch)
  ) {
    return true
  }
  return hasOriginalHexagramSignal(divinationData)
}
