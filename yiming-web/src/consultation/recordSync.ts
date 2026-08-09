import { hasBaziSkippedReason } from '../games/bazi/chartAnchor'
import { buildSpecializedReportModel } from './specializedReport'
import { sanitizeDisplayProse } from './programSignals'
import { buildRecordListSummary } from './recordSummary'
import type { ConsultationThread } from './types'

export const isSkippedDivinationData = (divinationData: unknown): boolean =>
  hasBaziSkippedReason(divinationData)

/** 八字仍为跳过盘时不 sync，避免云端固化「已解锁无盘」 */
export const shouldSyncConsultationThread = (thread: ConsultationThread): boolean =>
  !(thread.recommendation.method === 'bazi' && isSkippedDivinationData(thread.divinationData))

export interface ConsultationRecordDetailPayload {
  verdict: ReturnType<typeof buildSpecializedReportModel>['verdict']
  resultCard: ReturnType<typeof buildSpecializedReportModel>['resultCard']
  whyThisMatters: ReturnType<typeof buildSpecializedReportModel>['whyThisMatters']
  evidence: ReturnType<typeof buildSpecializedReportModel>['evidence']
  translation: ReturnType<typeof buildSpecializedReportModel>['translation']
  actionLinks: ReturnType<typeof buildSpecializedReportModel>['actionLinks']
  timing: ReturnType<typeof buildSpecializedReportModel>['timing']
  warnings: ReturnType<typeof buildSpecializedReportModel>['warnings']
}

export interface ConsultationSyncPayload {
  ownerId: string
  thread: {
    threadId: string
    method: ConsultationThread['recommendation']['method']
    category: ConsultationThread['intake']['category']
    preferredStyle?: ConsultationThread['intake']['preferredStyle']
    title: string
    summary: string
    isUnlocked: boolean
    /** 客户端版本时间；用于拒收晚到的旧 sync */
    updatedAt: number
    detail: ConsultationRecordDetailPayload
  }
}

export const buildConsultationSyncPayload = (ownerId: string, thread: ConsultationThread): ConsultationSyncPayload => {
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const detail = buildSpecializedReportModel(thread, report)

  return {
    ownerId,
    thread: {
      threadId: thread.id,
      method: thread.recommendation.method,
      category: thread.intake.category,
      ...(thread.intake.preferredStyle ? { preferredStyle: thread.intake.preferredStyle } : {}),
      title:
        sanitizeDisplayProse(report.summary.title) ||
        sanitizeDisplayProse(thread.intake.question) ||
        '咨询记录',
      summary:
        sanitizeDisplayProse(buildRecordListSummary(thread)) ||
        '当前记录已同步，完整判断见详情。',
      isUnlocked: thread.isUnlocked,
      updatedAt: thread.updatedAt,
      detail: {
        verdict: detail.verdict,
        resultCard: detail.resultCard,
        whyThisMatters: detail.whyThisMatters,
        evidence: detail.evidence,
        translation: detail.translation,
        actionLinks: detail.actionLinks,
        timing: detail.timing,
        warnings: detail.warnings,
      },
    },
  }
}
