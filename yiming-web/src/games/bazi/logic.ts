/**
 * 八字排盘入口：确定性引擎适配器 + 页面兼容工具
 */

import { getTimeRangeByHour, getWuxing } from '../../utils/ganzhiUtils'
import { buildBaZiChartFromBirthInfo } from './engine'
import type { BaZiChartData, BirthInfo } from './types'

export type { BaZiChartData, BirthInfo, FourPillars } from './types'

/**
 * 生成八字排盘（公历确定性四柱）
 * 农历输入在 v1 直接拒绝，避免假转换污染结果。
 */
export function generateBaZiChart(birthInfo: BirthInfo): BaZiChartData {
  return buildBaZiChartFromBirthInfo(birthInfo)
}

export function formatBaZiChart(chartData: BaZiChartData): string {
  const { fourPillars } = chartData
  return `${fourPillars.year.stem}${fourPillars.year.branch} ${fourPillars.month.stem}${fourPillars.month.branch} ${fourPillars.day.stem}${fourPillars.day.branch} ${fourPillars.hour.stem}${fourPillars.hour.branch}`
}

export function getWuxingColor(wuxing: string): string {
  const colors = {
    金: '#FFD700',
    木: '#22C55E',
    水: '#3B82F6',
    火: '#EF4444',
    土: '#8B4513',
  }
  return colors[wuxing as keyof typeof colors] || '#CCCCCC'
}

export function getGanZhiWuxing(ganOrZhi: string): string {
  return getWuxing(ganOrZhi)
}

export { getTimeRangeByHour }
