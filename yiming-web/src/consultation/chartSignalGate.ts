import { hasValidBaziChartSignal } from '../games/bazi/chartAnchor'
import { hasValidLiuyaoChartSignal } from '../games/liuyao/chartAnchor'
import { hasValidPalmistryChartSignal } from '../games/palmistry/mainLineAnchor'
import { hasValidQimenChartSignal } from '../games/qimen/chartAnchor'
import { hasValidDreamChartSignal } from '../games/zhougong/dreamAnchor'
import { isSkippedDivinationData } from './recordSync'
import type { ConsultationMethod } from './types'

/** 五法有效盘面门禁：skipped 八字盘仍有「待补全」信号，视为可展示 */
export const hasValidConsultationChartSignal = (
  method: ConsultationMethod,
  divinationData: unknown,
): boolean => {
  if (method === 'bazi' && isSkippedDivinationData(divinationData)) return true
  if (method === 'liuyao') return hasValidLiuyaoChartSignal(divinationData)
  if (method === 'qimen') return hasValidQimenChartSignal(divinationData)
  if (method === 'bazi') return hasValidBaziChartSignal(divinationData)
  if (method === 'zhougong') return hasValidDreamChartSignal(divinationData)
  if (method === 'palmistry') return hasValidPalmistryChartSignal(divinationData)
  return true
}

/** 创建/换法：跳过盘或空壳盘只用兜底报告，不采纳 AI / mergeProgramBasis 假信号 */
export const shouldUseFallbackReportOnly = (
  method: ConsultationMethod,
  divinationData: unknown,
): boolean =>
  isSkippedDivinationData(divinationData) ||
  !hasValidConsultationChartSignal(method, divinationData)
