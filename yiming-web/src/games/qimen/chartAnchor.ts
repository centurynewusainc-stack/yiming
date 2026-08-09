import { hasValidQimenBureauSignal } from './bureauAnchor'
import {
  hasValidQimenDutyAnchorSignal,
  hasValidQimenPalacePosition,
} from './dutyAnchor'
import { hasValidQimenPalacesSignal } from './usefulGod'
import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳奇门盘（无局数/九宫/值符值使/用神/四柱等有效信号）不算有效盘面，不注入知识选题 */
export const hasValidQimenChartSignal = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return false
  if (hasValidQimenBureauSignal(divinationData)) return true
  if (hasValidQimenPalacesSignal(divinationData.palaces)) return true
  if (hasValidQimenDutyAnchorSignal(divinationData)) return true
  if (
    hasValidQimenPalacePosition(divinationData.zhiFuPalace) ||
    hasValidQimenPalacePosition(divinationData.zhiShiPalace)
  ) {
    return true
  }
  if (readSubstantialChartString(divinationData.xunShou)) return true
  return Boolean(
    readSubstantialChartString(divinationData.year) ||
      readSubstantialChartString(divinationData.month) ||
      readSubstantialChartString(divinationData.day) ||
      readSubstantialChartString(divinationData.hour),
  )
}
