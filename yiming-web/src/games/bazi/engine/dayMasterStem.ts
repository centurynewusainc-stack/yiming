import { readSubstantialChartString } from '../../shared/chartString'

/** 空壳 dayMaster（空白/仅标点）不算有效日主信号 */
export const readDayMasterStem = (dayMaster: unknown): string | null =>
  readSubstantialChartString(dayMaster) ?? null

export const hasValidDayMasterSignal = (dayMaster: unknown): boolean =>
  readDayMasterStem(dayMaster) !== null
