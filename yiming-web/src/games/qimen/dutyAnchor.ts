import { readSubstantialChartString } from '../shared/chartString'
import { hasValidQimenUsefulGodSignal } from './usefulGod'

/** 空壳 dutyDoor（空白/仅标点）不算有效值使门信号 */
export const hasValidQimenDutyDoorSignal = (dutyDoor: unknown): boolean =>
  readSubstantialChartString(dutyDoor) != null

export const readQimenDutyDoor = (dutyDoor: unknown): string | null =>
  readSubstantialChartString(dutyDoor) ?? null

/** 空壳 dutyChief（空白/仅标点）不算有效值符星信号 */
export const hasValidQimenDutyChiefSignal = (dutyChief: unknown): boolean =>
  readSubstantialChartString(dutyChief) != null

export const readQimenDutyChief = (dutyChief: unknown): string | null =>
  readSubstantialChartString(dutyChief) ?? null

/** 空壳落宫（非 1–9 整数）不算有效值符/值使落宫信号 */
export const hasValidQimenPalacePosition = (position: unknown): boolean =>
  typeof position === 'number' && Number.isInteger(position) && position >= 1 && position <= 9

export const readQimenZhiShiPalace = (position: unknown): number | null =>
  hasValidQimenPalacePosition(position) ? (position as number) : null

export const readQimenZhiFuPalace = (position: unknown): number | null =>
  hasValidQimenPalacePosition(position) ? (position as number) : null

/** 值符/值使/用神宫任一有效，才视为值符值使锚点信号 */
export const hasValidQimenDutyAnchorSignal = (input: {
  dutyDoor?: unknown
  dutyChief?: unknown
  usefulGod?: unknown
}): boolean =>
  hasValidQimenDutyDoorSignal(input.dutyDoor) ||
  hasValidQimenDutyChiefSignal(input.dutyChief) ||
  hasValidQimenUsefulGodSignal(input.usefulGod)
