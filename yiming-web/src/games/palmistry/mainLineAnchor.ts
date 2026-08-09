import { readSubstantialChartString } from '../shared/chartString'

/** 空壳掌纹字段（空白/仅标点）不算有效主线信号 */
export const readPalmistryLineText = (value: unknown): string | null =>
  readSubstantialChartString(value) ?? null


export const hasValidPalmistryLineSignal = (value: unknown): boolean =>
  readPalmistryLineText(value) !== null

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳手相盘（四条主线皆空白）不算有效盘面，不注入知识选题 */
export const hasValidPalmistryChartSignal = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return false
  return (
    hasValidPalmistryLineSignal(divinationData.lineSummary) ||
    hasValidPalmistryLineSignal(divinationData.lifeLine) ||
    hasValidPalmistryLineSignal(divinationData.headLine) ||
    hasValidPalmistryLineSignal(divinationData.heartLine)
  )
}
