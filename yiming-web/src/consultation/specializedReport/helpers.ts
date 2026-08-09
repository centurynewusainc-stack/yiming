import type { ConsultationCategory, ConsultationReport } from '../types'
import { categoryImmediate } from '../categoryActionPlan'
import { hasSubstantialChartText, readSubstantialChartString } from '../../games/shared/chartString'
import type { SpecializedReportModel } from './types'

export const lineLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const
export const sentenceEndPattern = /[。！？]$/
export const isValidLine = (line: number): boolean => Number.isInteger(line) && line >= 1 && line <= 6
export const formatLine = (line: number): string => lineLabels[line - 1] ?? `${line}爻`
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
/** 空白或仅标点壳不算有效盘面字符串（与 readSubstantialChartString 同源） */
export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && hasSubstantialChartText(value.trim())

export const formatSentence = (text: string): string => {
  const normalized = readSubstantialChartString(text)
  if (!normalized) return ''
  return sentenceEndPattern.test(normalized) ? normalized : `${normalized}。`
}

export const joinSentences = (parts: string[]): string =>
  parts.map(formatSentence).filter(Boolean).join(' ')

export const createResultCard = (
  title: string,
  items: Array<{ label: string; value: string }>,
): NonNullable<SpecializedReportModel['resultCard']> => ({ title, items })

export const createWhyThisMatters = (
  title: string,
  summary: string,
  reasons: string[],
): NonNullable<SpecializedReportModel['whyThisMatters']> => ({ title, summary, reasons })

export const createTimingSection = (
  title: string,
  summary: string,
  reasons: string[],
  windows: Array<{ label: string; text: string }>,
): SpecializedReportModel['timing'] => ({ title, summary, reasons, windows })

export const createActionLink = (
  evidence: string,
  plainLanguage: string,
  action: string,
): SpecializedReportModel['actionLinks'][number] => ({ evidence, plainLanguage, action })

export const getPrimaryAction = (
  report: ConsultationReport,
  index: number,
  category?: ConsultationCategory,
): string =>
  report.actionPlan.immediate[index] ??
  report.actionPlan.shortTerm[index] ??
  report.actionPlan.immediate[0] ??
  report.actionPlan.shortTerm[0] ??
  (category ? categoryImmediate(category)[index] ?? categoryImmediate(category)[0] : undefined) ??
  '先观察当前变化。'

/** 专项报告时间窗理由：有议题时用议题定制短句 */
export const getCategoryTimingReasons = (category?: ConsultationCategory): string[] | null => {
  if (!category) return null
  switch (category) {
    case 'relationship':
      return [
        '7 天适合一次低压力互动试探，并记录回应与情绪。',
        '30 天复盘互动频率与情绪消耗，再决定是否加码。',
        '90 天看关系节奏是否可持续；反复消耗则调边界。',
      ]
    case 'career':
      return [
        '7 天适合收集关键条件与可撤回信息，不做不可逆切换。',
        '30 天对照关键条件是否兑现，再决定是否正式推进。',
        '90 天看主路径是否落地；卡住则启动备选排序。',
      ]
    case 'wealth':
      return [
        '7 天先写清收益上限、止损与观察窗口，只用小步验证。',
        '30 天按观察窗口复盘收益与回撤，再决定是否加仓。',
        '90 天看策略是否可复现；回撤失控则止损转向。',
      ]
    case 'family':
      return [
        '7 天只挑一件具体事项谈清责任与时间节点。',
        '30 天复盘责任分工是否真正落地，必要时缩小议题。',
        '90 天看相处节奏是否缓和；仍卡则分次推进。',
      ]
    case 'dream':
      return [
        '7 天把主意象落到一件醒后可执行的小事，并观察情绪底色。',
        '30 天观察同类梦是否减少、醒后情绪是否回落。',
        '90 天把梦提醒转成白天边界习惯，避免空转焦虑。',
      ]
    case 'fortune':
      return [
        '7 天先稳住作息与节奏，只做可撤回的小调整并记录指标。',
        '30 天复盘节奏指标是否稳住，再决定是否加减码。',
        '90 天看阶段节奏是否可持续；波动过大则改低波动安排。',
      ]
    default:
      return [
        '7 天适合收集信息、稳定情绪，并完成一次低风险确认。',
        '30 天观察趋势是否清晰，反馈正向再逐步推进。',
        '90 天看结果是否落地；反复拖延则调整期待或方案。',
      ]
  }
}
