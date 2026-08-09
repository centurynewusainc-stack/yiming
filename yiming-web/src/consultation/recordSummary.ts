import { hasBaziSkippedReason } from '../games/bazi/chartAnchor'
import { hasSubstantialChartText } from '../games/shared/chartString'
import { buildCategoryFollowUpActionHint } from './categoryActionPlan'
import { hasValidConsultationChartSignal } from './chartSignalGate'
import {
  firstKnowledgeFrameworkHint,
  firstProgramHint,
  isBlankProgramSignalShell,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
} from './programSignals'
import { asConsultationCategory, buildFallbackReport } from './reportTemplate'
import type { ConsultationThread } from './types'

const isSkippedDivinationData = (divinationData: unknown): boolean => hasBaziSkippedReason(divinationData)

const resolveFallbackReport = (thread: ConsultationThread) =>
  buildFallbackReport(thread.intake, thread.recommendation.method, thread.divinationData)

/** 列表/sync/详情投影：跳过盘、空壳盘，或有效盘面但报告仅剩空壳污染时从 divinationData 重算 */
export const shouldRecomputeRecordSummarySignals = (thread: ConsultationThread): boolean => {
  if (
    isSkippedDivinationData(thread.divinationData) ||
    !hasValidConsultationChartSignal(thread.recommendation.method, thread.divinationData)
  ) {
    return true
  }
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const rawSignals = report.divinationBasis.coreSignals
  const hasBlankShell = rawSignals.some(
    (signal) => typeof signal === 'string' && isBlankProgramSignalShell(signal),
  )
  // 仅当已无实质程序线索且仍有空壳时重算；混合污染由展示 sanitize / 解锁 full 面闸门处理
  return hasBlankShell && !firstProgramHint(rawSignals)
}

export const resolveRecordSummarySignals = (thread: ConsultationThread): string[] => {
  if (shouldRecomputeRecordSummarySignals(thread)) {
    return resolveFallbackReport(thread).divinationBasis.coreSignals
  }
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  return report.divinationBasis.coreSignals
}

/** 详情/分享展示：与 resolveRecordSummarySignals 同源 explanation，避免只重算 chips 仍展示污染 prose */
export const resolveRecordDisplayExplanation = (thread: ConsultationThread): string => {
  const explanation = shouldRecomputeRecordSummarySignals(thread)
    ? resolveFallbackReport(thread).divinationBasis.explanation
    : (thread.isUnlocked ? thread.fullReport : thread.freeReport).divinationBasis.explanation
  return sanitizeDisplayProse(explanation)
}

const PROGRAM_HINT_LABEL = '程序线索：'
const FRAMEWORK_HINT_LABEL = '知识框架：'
const ACTION_HINT_LABEL = '议题行动：'
const SUMMARY_SENTENCE_END = /[。．！？\n]/u

const nextSummarySegmentIndex = (text: string, fromIndex: number): number => {
  const markers = [ACTION_HINT_LABEL, FRAMEWORK_HINT_LABEL, PROGRAM_HINT_LABEL]
  let end = text.length
  for (const marker of markers) {
    const idx = text.indexOf(` ${marker}`, fromIndex)
    if (idx >= 0) end = Math.min(end, idx)
  }
  const rel = text.slice(fromIndex).search(SUMMARY_SENTENCE_END)
  if (rel >= 0) end = Math.min(end, fromIndex + rel)
  return end
}

/** 嵌入段空壳判定：首 token（去尾句读），避免「— 建议…」把后续正文算进 payload */
const embeddedHintShellToken = (payload: string): string => {
  const token = payload.trim().split(/\s+/u)[0] ?? ''
  return token.replace(/[。．！？；;]+$/u, '')
}

/** 读取嵌入线索段：present=标签存在；shellToken 用于空壳判定；stripEnd 仅剥标签+空壳 token */
const readEmbeddedHint = (
  text: string,
  label: string,
): { present: boolean; payload: string; shellToken: string; idx: number; stripEnd: number } => {
  const idx = text.indexOf(label)
  if (idx < 0) return { present: false, payload: '', shellToken: '', idx: -1, stripEnd: -1 }
  const payloadStart = idx + label.length
  const segmentEnd = nextSummarySegmentIndex(text, payloadStart)
  const rawSlice = text.slice(payloadStart, segmentEnd)
  const payload = rawSlice.trim()
  const shellToken = embeddedHintShellToken(payload)
  const leadingWs = rawSlice.match(/^\s*/u)?.[0].length ?? 0
  let stripEnd = payloadStart + leadingWs + shellToken.length
  if (SUMMARY_SENTENCE_END.test(text[stripEnd] ?? '')) stripEnd += 1
  if (text[stripEnd] === ' ') stripEnd += 1
  return { present: true, payload, shellToken, idx, stripEnd }
}

const stripEmbeddedHint = (text: string, label: string): string => {
  const hint = readEmbeddedHint(text, label)
  if (!hint.present || hint.idx < 0) return text
  return `${text.slice(0, hint.idx)}${text.slice(hint.stripEnd)}`.replace(/\s{2,}/g, ' ').trim()
}

const isStaleFrameworkHint = (shellToken: string): boolean => {
  const trimmed = shellToken.trim()
  return trimmed.length === 0 || trimmed.includes('.')
}

const summarySignalSuffix = (signals: string[]): string => {
  const programHint = firstProgramHint(signals)
  if (programHint) return `程序线索：${programHint}`
  const frameworkHint = firstKnowledgeFrameworkHint(signals)
  return frameworkHint ?? ''
}

/** 与 backend sanitizeConsultationSummary 同源：剥离句中空壳嵌入（不回填） */
export const sanitizeConsultationSummary = (value: string | null | undefined): string => {
  let text = sanitizeDisplayProse(value)
  if (!text) return ''

  const program = readEmbeddedHint(text, PROGRAM_HINT_LABEL)
  if (
    program.present &&
    !(hasSubstantialChartText(program.shellToken) && !isBlankProgramSignalShell(program.shellToken))
  ) {
    text = stripEmbeddedHint(text, PROGRAM_HINT_LABEL)
  }

  const framework = readEmbeddedHint(text, FRAMEWORK_HINT_LABEL)
  if (
    framework.present &&
    !(hasSubstantialChartText(framework.shellToken) && !isStaleFrameworkHint(framework.shellToken))
  ) {
    text = stripEmbeddedHint(text, FRAMEWORK_HINT_LABEL)
  }

  const action = readEmbeddedHint(text, ACTION_HINT_LABEL)
  if (action.present && !hasSubstantialChartText(action.shellToken)) {
    text = stripEmbeddedHint(text, ACTION_HINT_LABEL)
  }

  return text
}

/** 记录列表/云端同步摘要：结论短句 + 程序线索（或缺省时知识框架）+ 议题行动提示 */
export const buildRecordListSummary = (thread: ConsultationThread): string => {
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const conclusion = sanitizeConsultationSummary(report.summary.conclusion)
  const shortConclusion = conclusion
    ? conclusion.length > 36
      ? `${conclusion.slice(0, 36).replace(/[。．.…]+$/u, '')}…`
      : conclusion
    : ''
  const signalTip = summarySignalSuffix(resolveRecordSummarySignals(thread))
  const actionTip = buildCategoryFollowUpActionHint(thread.intake.category)
  return [shortConclusion, signalTip, actionTip].filter(Boolean).join(' ')
}

/** 云端列表摘要：剥离空壳议题行动；若缺有效行动且类别可识别，则补齐提示 */
export const ensureSummaryCategoryAction = (
  summary: string | null | undefined,
  category: unknown,
): string | null => {
  const text = sanitizeConsultationSummary(summary)
  if (!text) return null

  const action = readEmbeddedHint(text, ACTION_HINT_LABEL)
  const hasValidAction = Boolean(action.present && hasSubstantialChartText(action.shellToken))
  let base = text
  if (action.present && !hasValidAction) {
    base = stripEmbeddedHint(base, ACTION_HINT_LABEL)
  }
  if (hasValidAction) return base || null

  const parsed = asConsultationCategory(category)
  if (!parsed) return base || null
  if (!base) return buildCategoryFollowUpActionHint(parsed)
  return `${base} ${buildCategoryFollowUpActionHint(parsed)}`.replace(/\s{2,}/g, ' ').trim()
}

/** 云端摘要：若缺程序线索/知识框架且有可用信号，则补齐；旧 sync 固化的空壳/slug/仅标点线索会剥离并重写 */
export const ensureSummaryProgramHint = (
  summary: string | null | undefined,
  signals: unknown,
): string | null => {
  const text = sanitizeConsultationSummary(summary)
  if (!text) return null

  const sanitized = sanitizeBasisSignals(Array.isArray(signals) ? signals : [], 5)
  const suffix = summarySignalSuffix(sanitized)

  const program = readEmbeddedHint(text, PROGRAM_HINT_LABEL)
  const framework = readEmbeddedHint(text, FRAMEWORK_HINT_LABEL)
  const hasValidProgram = Boolean(
    program.present &&
      hasSubstantialChartText(program.shellToken) &&
      !isBlankProgramSignalShell(program.shellToken),
  )
  const hasValidFramework = Boolean(
    framework.present &&
      hasSubstantialChartText(framework.shellToken) &&
      !isStaleFrameworkHint(framework.shellToken),
  )

  let base = text
  if (program.present && !hasValidProgram) {
    base = stripEmbeddedHint(base, PROGRAM_HINT_LABEL)
  }
  if (framework.present && !hasValidFramework) {
    base = stripEmbeddedHint(base, FRAMEWORK_HINT_LABEL)
  }

  if (hasValidProgram || hasValidFramework) {
    if (base !== text && suffix) {
      return `${base} ${suffix}`.replace(/\s{2,}/g, ' ').trim()
    }
    return base || null
  }

  if (!suffix) return base || null
  if (!base) return suffix
  return `${base} ${suffix}`
}
