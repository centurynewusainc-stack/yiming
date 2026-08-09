import { readSubstantialChartString } from '../shared/chartString'

export type YingQiHint = {
  method: 'yingqi-hint-v1'
  primaryWindow: '7天' | '30天' | '90天'
  reasons: string[]
}

/**
 * 应期线索雏形：只给观察窗口建议，不是每日运势/精确日期引擎。
 */
export const suggestYingQiHints = (input: {
  movingLines: number[]
  dayBranch?: string
  monthBranch?: string
  useGodPositions?: number[]
}): YingQiHint => {
  const reasons: string[] = []
  const hasMoving = input.movingLines.length > 0
  const useGodMoving =
    hasMoving &&
    (input.useGodPositions ?? []).some((position) => input.movingLines.includes(position))
  const dayBranch = readSubstantialChartString(input.dayBranch) ?? ''
  const monthBranch = readSubstantialChartString(input.monthBranch) ?? ''

  if (useGodMoving) {
    reasons.push('用神爻发动，优先观察短期（7天）内动爻第一轮变化是否出现')
    return { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons }
  }

  if (hasMoving) {
    reasons.push(`本卦有${input.movingLines.length}处动爻，局势仍在变化，先看7天节奏`)
    if (dayBranch) {
      reasons.push(`日辰在${dayBranch}，短期判断以日辰生克动爻为参照`)
    }
    return { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons }
  }

  reasons.push('静卦无明显发动，先看30天内趋势是否保持')
  if (monthBranch) {
    reasons.push(`月建在${monthBranch}，中期观察可对照月令旺衰`)
  }
  reasons.push('若30天内仍无明显变化，再用90天节点复盘是否值得继续投入')
  return { method: 'yingqi-hint-v1', primaryWindow: '30天', reasons }
}
