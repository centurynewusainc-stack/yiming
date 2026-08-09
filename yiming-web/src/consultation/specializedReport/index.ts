import type { ConsultationCategory, ConsultationMethod, ConsultationReport, ConsultationThread } from '../types'
import { displayChartSignals, sanitizeDisplayProse } from '../programSignals'
import { sanitizeConsultationSummary } from '../recordSummary'
import {
  resolveRecordDisplayExplanation,
  resolveRecordSummarySignals,
  shouldRecomputeRecordSummarySignals,
} from '../recordSummary'
import { buildMethodMisreadingWarning } from '../../knowledge/knowledgeTopicLabel'
import {
  createActionLink,
  createTimingSection,
  getCategoryTimingReasons,
  getPrimaryAction,
  joinSentences,
} from './helpers'
import { buildBaziSpecializedReport } from './bazi'
import { buildLiuyaoSpecializedReport } from './liuyao'
import { buildPalmistrySpecializedReport } from './palmistry'
import { buildQimenSpecializedReport } from './qimen'
import { buildZhougongSpecializedReport } from './zhougong'
import type { SpecializedReportModel } from './types'

const isFullConsultationThread = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'id' | 'intake' | 'isUnlocked' | 'freeReport' | 'fullReport'>>,
): thread is ConsultationThread =>
  Boolean(
    thread.intake &&
      typeof thread.isUnlocked === 'boolean' &&
      thread.freeReport &&
      thread.fullReport &&
      typeof thread.id === 'string',
  )

/** 空壳/跳过盘或报告仅剩空壳污染时，与列表/详情同源从盘面重算信号后再专报渲染 */
const sanitizeReportAgainstThread = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake' | 'isUnlocked' | 'freeReport' | 'fullReport' | 'id'>>,
  report: ConsultationReport,
): ConsultationReport => {
  if (!isFullConsultationThread(thread) || !shouldRecomputeRecordSummarySignals(thread)) {
    return report
  }
  return {
    ...report,
    divinationBasis: {
      ...report.divinationBasis,
      coreSignals: resolveRecordSummarySignals(thread),
      explanation: resolveRecordDisplayExplanation(thread) || report.divinationBasis.explanation,
    },
  }
}

const withPreferredProgramSignals = (report: ConsultationReport): ConsultationReport => ({
  ...report,
  summary: {
    ...report.summary,
    title: sanitizeDisplayProse(report.summary.title) || '本次咨询报告',
    conclusion:
      sanitizeConsultationSummary(report.summary.conclusion) ||
      '当前摘要以程序盘面线索为主，完整结论解锁后查看。',
  },
  divinationBasis: {
    ...report.divinationBasis,
    coreSignals: displayChartSignals(report.divinationBasis.coreSignals),
    explanation: sanitizeConsultationSummary(report.divinationBasis.explanation),
  },
  situation: {
    currentState: sanitizeConsultationSummary(report.situation.currentState),
    opportunity: sanitizeConsultationSummary(report.situation.opportunity),
    obstacle: sanitizeConsultationSummary(report.situation.obstacle),
    hiddenFactors: report.situation.hiddenFactors.map(sanitizeConsultationSummary).filter(Boolean),
  },
  riskWarnings: report.riskWarnings.map(sanitizeConsultationSummary).filter(Boolean),
  actionPlan: {
    immediate: report.actionPlan.immediate.map(sanitizeConsultationSummary).filter(Boolean),
    shortTerm: report.actionPlan.shortTerm.map(sanitizeConsultationSummary).filter(Boolean),
    avoid: report.actionPlan.avoid.map(sanitizeConsultationSummary).filter(Boolean),
  },
  timeline: {
    sevenDays: sanitizeConsultationSummary(report.timeline.sevenDays),
    thirtyDays: sanitizeConsultationSummary(report.timeline.thirtyDays),
    ninetyDays: sanitizeConsultationSummary(report.timeline.ninetyDays),
  },
  followUpSuggestions: report.followUpSuggestions.map(sanitizeConsultationSummary).filter(Boolean),
})

const buildGenericModelForCategory = (
  method: ConsultationMethod,
  report: ConsultationReport,
  category?: ConsultationCategory,
): SpecializedReportModel => ({
  method,
  verdict: {
    title: '当前判断',
    conclusion: report.summary.conclusion,
    confidence: report.summary.confidence,
  },
  resultCard: null,
  whyThisMatters: null,
  evidence: {
    title: '术数依据',
    items: report.divinationBasis.coreSignals,
    explanation: report.divinationBasis.explanation,
  },
  translation: {
    title: '白话解释',
    text: joinSentences([
      report.situation.currentState,
      report.situation.opportunity,
      report.situation.obstacle ? `主要阻力是：${report.situation.obstacle}` : '',
    ]),
  },
  actionLinks: report.divinationBasis.coreSignals
    .slice(0, 3)
    .map((signal, index) =>
      createActionLink(
        signal,
        report.situation.hiddenFactors[index] ?? report.situation.currentState,
        getPrimaryAction(report, index, category),
      ),
    ),
  timing: createTimingSection(
    '时间窗口',
    report.timeline.thirtyDays,
    getCategoryTimingReasons(category) ?? [],
    [
      { label: '7 天', text: report.timeline.sevenDays },
      { label: '30 天', text: report.timeline.thirtyDays },
      { label: '90 天', text: report.timeline.ninetyDays },
    ],
  ),
  warnings: report.riskWarnings,
})

export const buildSpecializedReportModel = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake' | 'isUnlocked' | 'freeReport' | 'fullReport' | 'id'>>,
  report: ConsultationReport,
): SpecializedReportModel => {
  const category = thread.intake?.category
  const orderedReport = withPreferredProgramSignals(sanitizeReportAgainstThread(thread, report))
  const buildGenericModel = (method: ConsultationMethod, nextReport: ConsultationReport) =>
    buildGenericModelForCategory(method, withPreferredProgramSignals(nextReport), category)

  const model =
    thread.recommendation.method === 'liuyao' && orderedReport.divinationBasis.method === 'liuyao'
      ? buildLiuyaoSpecializedReport(thread, orderedReport, buildGenericModel)
      : thread.recommendation.method === 'bazi' && orderedReport.divinationBasis.method === 'bazi'
        ? buildBaziSpecializedReport(thread, orderedReport, buildGenericModel)
        : thread.recommendation.method === 'qimen' && orderedReport.divinationBasis.method === 'qimen'
          ? buildQimenSpecializedReport(thread, orderedReport, buildGenericModel)
          : thread.recommendation.method === 'zhougong' &&
              orderedReport.divinationBasis.method === 'zhougong'
            ? buildZhougongSpecializedReport(thread, orderedReport, buildGenericModel)
            : thread.recommendation.method === 'palmistry' &&
                orderedReport.divinationBasis.method === 'palmistry'
              ? buildPalmistrySpecializedReport(thread, orderedReport, buildGenericModel)
              : buildGenericModel(thread.recommendation.method, orderedReport)

  const misreading = buildMethodMisreadingWarning(
    thread.recommendation.method,
    thread.divinationData,
  )
  if (!misreading || model.warnings.some((item) => item.includes('避免误判'))) {
    return model
  }
  return {
    ...model,
    warnings: [...model.warnings, misreading],
  }
}

export type { BaziSource, LiuyaoSource, PalmistrySource, QimenSource, SpecializedReportModel, ZhougongSource } from './types'
