import { hasValidDayMasterRootsSignal } from './engine/dayMasterRoots'
import {
  hasValidDayMasterStrengthSignal,
} from './engine/dayMasterStrength'
import { hasValidDayMasterSignal } from './engine/dayMasterStem'
import { hasValidHiddenStemsSignal } from './engine/hiddenStems'
import { hasValidNaYinSignal } from './engine/naYin'
import { hasValidTenGodsSignal } from './engine/tenGods'
import { hasValidTwelveStagesSignal } from './engine/twelveStages'
import { readGanZhiParts, readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 实质跳过原因；空白/仅标点壳不算已跳过排盘 */
export const readBaziSkippedReason = (divinationData: unknown): string | undefined => {
  if (!isRecord(divinationData)) return undefined
  return readSubstantialChartString(divinationData.skippedReason)
}

export const hasBaziSkippedReason = (divinationData: unknown): boolean =>
  Boolean(readBaziSkippedReason(divinationData))

const hasValidBaziDayPillar = (divinationData: Record<string, unknown>): boolean => {
  const fourPillars = isRecord(divinationData.fourPillars) ? divinationData.fourPillars : null
  if (fourPillars) {
    const day = fourPillars.day
    if (
      isRecord(day) &&
      readSubstantialChartString(day.stem) &&
      readSubstantialChartString(day.branch)
    ) {
      return true
    }
    if (readGanZhiParts(day)) return true
  }
  const pillars = isRecord(divinationData.pillars) ? divinationData.pillars : null
  return pillars != null && Boolean(readGanZhiParts(pillars.day))
}

/** 空壳八字盘（无四柱/日主/十神/通根等有效信号）不算有效盘面，不注入知识选题 */
export const hasValidBaziChartSignal = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return false
  if (hasBaziSkippedReason(divinationData)) return false
  if (hasValidDayMasterSignal(divinationData.dayMaster)) return true
  if (hasValidDayMasterStrengthSignal(divinationData.dayMasterStrength)) return true
  if (hasValidTenGodsSignal(divinationData.tenGods)) return true
  if (hasValidTwelveStagesSignal(divinationData.twelveStages)) return true
  if (hasValidHiddenStemsSignal(divinationData.hiddenStems)) return true
  if (hasValidDayMasterRootsSignal(divinationData.dayMasterRoots)) return true
  if (hasValidNaYinSignal(divinationData.naYin)) return true
  return hasValidBaziDayPillar(divinationData)
}
