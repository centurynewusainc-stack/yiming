import { resolveRecordSummarySignals } from './recordSummary'
import { categoryLabel } from './reportTemplate'
import { buildCategoryFollowUpActionHint, posterHookForCategory } from './categoryActionPlan'
import { sanitizeConsultationSummary } from './recordSummary'
import { preferredStyleLabel } from './preferredStyle'
import {
  filterChartProgramSignals,
  isBlankProgramSignalShell,
  preferProgramSignals,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
} from './programSignals'
import { joinSentences } from './specializedReport/helpers'
import type { ConsultationMethod, ConsultationThread, PreferredStyle } from './types'

/** 分享盘面：伏吟/反吟/门迫/星迫/空亡优先靠前展示 */
export const prioritizeYinYangShareSignals = (signals: string[]): string[] => {
  const preferred = preferProgramSignals(signals)
  const isPattern = (signal: string) =>
    !isBlankProgramSignalShell(signal) &&
    (signal.includes('伏吟') ||
    signal.includes('反吟') ||
    signal.includes('门迫') ||
    signal.includes('星迫') ||
    signal.includes('空亡') ||
    signal.includes('击刑') ||
    signal.includes('入墓') ||
    signal.includes('世应六冲') ||
    signal.includes('世应六合') ||
    signal.includes('世应六害') ||
    signal.includes('世应相刑') ||
    signal.includes('日月六冲') ||
    signal.includes('日月六合') ||
    signal.includes('日月六害') ||
    signal.includes('日月相刑') ||
    signal.includes('日月半合') ||
    signal.includes('日时六冲') ||
    signal.includes('日时六合') ||
    signal.includes('日时六害') ||
    signal.includes('日时相刑') ||
    signal.includes('日时半合') ||
    signal.includes('年日六冲') ||
    signal.includes('年日六合') ||
    signal.includes('年日六害') ||
    signal.includes('年日相刑') ||
    signal.includes('年日半合') ||
    signal.includes('月时六冲') ||
    signal.includes('月时六合') ||
    signal.includes('月时六害') ||
    signal.includes('月时相刑') ||
    signal.includes('月时半合') ||
    signal.includes('年月六冲') ||
    signal.includes('年月六合') ||
    signal.includes('年月六害') ||
    signal.includes('年月相刑') ||
    signal.includes('年月半合') ||
    signal.includes('年时六冲') ||
    signal.includes('年时六合') ||
    signal.includes('年时六害') ||
    signal.includes('年时相刑') ||
    signal.includes('年时半合') ||
    signal.includes('月破') ||
    signal.includes('日破') ||
    signal.includes('化进') ||
    signal.includes('化退') ||
    signal.includes('日害') ||
    signal.includes('月害') ||
    signal.includes('日刑') ||
    signal.includes('月刑') ||
    signal.includes('日半合') ||
    signal.includes('月半合') ||
    signal.includes('三合'))
  const patterns = preferred.filter(isPattern)
  const rest = preferred.filter((signal) => !isPattern(signal))
  return [...patterns, ...rest]
}

/** 有伏吟/反吟/门迫/星迫/空亡/世应或柱支冲合/月破/日破/化进化退/日/月半合时覆盖通用海报钩子 */
export const posterHookFromProgramSignals = (
  signals: string[],
  fallback: string,
): string => {
  // 空壳标签（如「门迫：」「伏吟：—」）不得触发格局钩子
  const chartSignals = filterChartProgramSignals(signals)
  if (chartSignals.some((signal) => signal.includes('门迫'))) return '先放缓加压，再换更顺的入口'
  if (chartSignals.some((signal) => signal.includes('星迫'))) return '先降压换策略口，再小范围试探'
  if (chartSignals.some((signal) => signal.includes('击刑'))) return '先降压换入口，再小范围试探'
  if (chartSignals.some((signal) => signal.includes('入墓'))) return '先稳住再小范围试探，别硬冲'
  if (chartSignals.some((signal) => signal.includes('空亡'))) return '先验证再加压，别重仓硬冲'
  if (chartSignals.some((signal) => signal.includes('化退'))) return '先稳住变化节奏，再小步试探'
  if (chartSignals.some((signal) => signal.includes('日破'))) return '先稳住当日节奏，再小步试探'
  if (chartSignals.some((signal) => signal.includes('日害'))) return '先降压对齐，再小步试探'
  if (chartSignals.some((signal) => signal.includes('月害'))) return '先降压对齐，再小步试探'
  if (chartSignals.some((signal) => signal.includes('日刑'))) return '先降压对齐，再小步试探'
  if (chartSignals.some((signal) => signal.includes('月刑'))) return '先降压对齐，再小步试探'
  if (chartSignals.some((signal) => signal.includes('月破'))) return '先稳住关键爻，再小步试探'
  if (chartSignals.some((signal) => signal.includes('化进'))) return '可小步加压验证，别一次梭哈'
  if (
    chartSignals.some(
      (signal) =>
        signal.includes('世应六冲') ||
        signal.includes('世应六害') ||
        signal.includes('世应相刑') ||
        signal.includes('日月六冲') ||
        signal.includes('日月六害') ||
        signal.includes('日月相刑') ||
        signal.includes('日时六冲') ||
        signal.includes('日时六害') ||
        signal.includes('日时相刑') ||
        signal.includes('年日六冲') ||
        signal.includes('年日六害') ||
        signal.includes('年日相刑') ||
        signal.includes('月时六冲') ||
        signal.includes('月时六害') ||
        signal.includes('月时相刑') ||
        signal.includes('年月六冲') ||
        signal.includes('年月六害') ||
        signal.includes('年月相刑') ||
        signal.includes('年时六冲') ||
        signal.includes('年时六害') ||
        signal.includes('年时相刑'),
    )
  )
    return '先降压对齐，再小步试探'
  if (
    chartSignals.some(
      (signal) =>
        signal.includes('世应六合') ||
        signal.includes('日月六合') ||
        signal.includes('日月半合') ||
        signal.includes('日时六合') ||
        signal.includes('日时半合') ||
        signal.includes('年日六合') ||
        signal.includes('年日半合') ||
        signal.includes('月时六合') ||
        signal.includes('月时半合') ||
        signal.includes('年月六合') ||
        signal.includes('年月半合') ||
        signal.includes('年时六合') ||
        signal.includes('年时半合') ||
        signal.includes('日半合') ||
        signal.includes('月半合') ||
        signal.includes('三合'),
    )
  )
    return '先小范围确认，再决定是否加码'
  if (chartSignals.some((signal) => signal.includes('反吟'))) return '先降压换入口，再小步试探'
  if (chartSignals.some((signal) => signal.includes('伏吟'))) return '先换入口，再决定是否加压'
  return fallback
}

export interface ShareSummary {
  title: string
  method: ConsultationMethod
  methodLabel: string
  /** 议题类别中文标签，与入口/档案同源 */
  categoryLabel: string
  /** 表达风格中文标签，与入口/档案同源 */
  preferredStyleLabel: string
  conclusion: string
  basisSignals: string[]
  translation: string
  action: string
  timeline: string
  posterHook: string
  /** 议题即时动作 + 避坑，与 CategoryActionHint 同源 */
  categoryActionHint: string
  originalQuestionPreview: string
}

export interface ShareSnapshotPayload {
  title: string
  /** 旧快照可能缺失；前端用 methodLabel 兜底识别解梦/手相 */
  method?: ConsultationMethod
  methodLabel: string
  /** 旧快照可能缺失；前端可用 title 解析兜底 */
  categoryLabel?: string
  /** 旧快照可能缺失；公开壳可兜底「专业清晰」 */
  preferredStyle?: PreferredStyle
  preferredStyleLabel?: string
  conclusion: string
  basisSignals: string[]
  translation: string
  action: string
  timeline: string
  posterHook: string
  /** 旧快照可能缺失；公开壳可用 categoryLabel 兜底 */
  categoryActionHint?: string
}

const posterHookForMethod = (method: ConsultationThread['recommendation']['method']): string => {
  if (method === 'zhougong') return '把梦当提醒，不当预言'
  if (method === 'palmistry') return '先看节奏边界，不是医疗诊断'
  if (method === 'bazi') return '先稳住阶段节奏，再谈加减码'
  if (method === 'qimen') return '先找对入口，再决定是否加压'
  return '先稳住节奏，再看真实反馈'
}

export const buildShareSummary = (thread: ConsultationThread): ShareSummary => {
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const topicLabel = categoryLabel(thread.intake.category)
  const resolvedSignals = resolveRecordSummarySignals(thread)
  const basisSignals = prioritizeYinYangShareSignals(
    sanitizeBasisSignals(resolvedSignals, 5),
  ).slice(0, 3)

  const immediate =
    sanitizeConsultationSummary(report.actionPlan.immediate[0]) || '先把问题拆小，再选择低风险行动。'
  const avoid = sanitizeConsultationSummary(report.actionPlan.avoid[0])
  const actionLine = avoid
    ? `${immediate.replace(/[。．.！!？?]$/u, '')}；${avoid}`
    : immediate
  const translation =
    joinSentences([
      sanitizeConsultationSummary(report.situation.opportunity),
      sanitizeConsultationSummary(report.situation.obstacle)
        ? `主要阻力是：${sanitizeConsultationSummary(report.situation.obstacle)}`
        : '',
    ]) || '短期不适合直接摊牌，先看真实反馈，再决定要不要继续推进。'
  const styleLabel = preferredStyleLabel(thread.intake.preferredStyle)
  const defaultHook =
    posterHookForCategory(thread.intake.category) ?? posterHookForMethod(thread.recommendation.method)
  const conclusion =
    sanitizeConsultationSummary(report.summary.conclusion) ||
    '当前摘要以程序盘面线索为主，完整结论解锁后查看。'
  return {
    title: sanitizeDisplayProse(`一份${topicLabel}咨询摘要`) || `一份${topicLabel}咨询摘要`,
    method: thread.recommendation.method,
    methodLabel: thread.recommendation.label,
    categoryLabel: topicLabel,
    preferredStyleLabel: styleLabel,
    conclusion,
    basisSignals,
    translation,
    action: actionLine,
    timeline:
      sanitizeConsultationSummary(report.timeline.sevenDays) || '先观察近期变化。',
    posterHook:
      sanitizeDisplayProse(
        posterHookFromProgramSignals(
          filterChartProgramSignals(resolvedSignals),
          defaultHook,
        ),
      ) || defaultHook,
    categoryActionHint: buildCategoryFollowUpActionHint(thread.intake.category),
    originalQuestionPreview: `${topicLabel} · 具体问题已隐藏`,
  }
}

export const buildShareSnapshotPayload = (thread: ConsultationThread): ShareSnapshotPayload => {
  const summary = buildShareSummary(thread)
  const preferredStyle = thread.intake.preferredStyle

  return {
    title: summary.title,
    method: summary.method,
    methodLabel: summary.methodLabel,
    categoryLabel: summary.categoryLabel,
    ...(preferredStyle ? { preferredStyle } : {}),
    preferredStyleLabel: summary.preferredStyleLabel,
    conclusion: summary.conclusion,
    basisSignals: summary.basisSignals,
    translation: summary.translation,
    action: summary.action,
    timeline: summary.timeline,
    posterHook: summary.posterHook,
    categoryActionHint: summary.categoryActionHint,
  }
}
