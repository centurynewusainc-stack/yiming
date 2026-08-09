import { resolveCloudOwnerId } from '../core/account'
import { reconcileStaleBaziConsultationThread } from '../consultation/service'
import { getConsultationThreads } from '../consultation/storage'
import { sanitizeBasisSignals, sanitizeDisplayProse } from '../consultation/programSignals'
import { buildRecordListSummary, resolveRecordSummarySignals } from '../consultation/recordSummary'
import type { ConsultationThread } from '../consultation/types'
import { getConsultationRecords, type ConsultationListItemRecord } from './recordApi'

export interface ConsultationRecordsState {
  mode:
    | 'loading'
    | 'backend_ready'
    | 'local_no_owner'
    | 'local_backend_error'
    | 'local_backend_empty_with_local'
    | 'local_only_empty'
  backendRecords: ConsultationListItemRecord[]
  localThreads: ConsultationThread[]
}

/** 列表加载前对账八字跳过态，再读本机 threads（补档返回后摘要才会对齐） */
const refreshReconciledLocalThreads = async (): Promise<ConsultationThread[]> => {
  const threads = getConsultationThreads()
  await Promise.all(threads.map((thread) => reconcileStaleBaziConsultationThread(thread.id)))
  return getConsultationThreads()
}

/** 本机线程投影为列表项（用于 sync 尚未落云、云端列表缺该 id） */
const threadToListItem = (
  thread: ConsultationThread,
  ownerId: string,
): ConsultationListItemRecord => {
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  return {
    threadId: thread.id,
    ownerId,
    method: thread.recommendation.method,
    category: thread.intake.category,
    ...(thread.intake.preferredStyle ? { preferredStyle: thread.intake.preferredStyle } : {}),
    title:
      sanitizeDisplayProse(report.summary.title) ||
      sanitizeDisplayProse(thread.intake.question) ||
      '咨询记录',
    summary: sanitizeDisplayProse(buildRecordListSummary(thread)) || '',
    basisSignals: sanitizeBasisSignals(resolveRecordSummarySignals(thread), 5),
    isUnlocked: thread.isUnlocked,
    updatedAt: thread.updatedAt,
  }
}

/** 本机刚解锁/换法且 sync 尚未落盘时，用更新的本机字段覆盖云端列表项；云端缺 id 的本机 thread 一并并入 */
export const applyNewerLocalListOverrides = (
  backendRecords: ConsultationListItemRecord[],
  localThreads: ConsultationThread[],
  ownerId = '',
): ConsultationListItemRecord[] => {
  if (localThreads.length === 0) return backendRecords

  const localById = new Map(localThreads.map((thread) => [thread.id, thread]))
  const backendIds = new Set(backendRecords.map((record) => record.threadId))

  const merged = backendRecords.map((record) => {
    const local = localById.get(record.threadId)
    // 本机更新更晚，或本机已解锁而云端仍锁定 → 用本机覆盖（解锁单调，不限同戳）
    // 本机已有追问且版本不落后：与详情 loader 对齐，避免列表仍挂云端摘要
    const shouldPreferLocal =
      Boolean(local) &&
      (local!.updatedAt > record.updatedAt ||
        (local!.isUnlocked && !record.isUnlocked) ||
        // 云端不含 messages：本机已有追问时优先本机，避免晚到 sync 用更高 updatedAt 盖掉未落盘追问
        local!.messages.length > 0 ||
        (local!.recommendation.method !== record.method && local!.updatedAt >= record.updatedAt))
    if (!shouldPreferLocal || !local) return record

    const report = local.isUnlocked ? local.fullReport : local.freeReport
    return {
      ...record,
      method: local.recommendation.method,
      category: local.intake.category,
      ...(local.intake.preferredStyle ? { preferredStyle: local.intake.preferredStyle } : {}),
      title:
        sanitizeDisplayProse(report.summary.title) ||
        sanitizeDisplayProse(local.intake.question) ||
        sanitizeDisplayProse(record.title) ||
        '咨询记录',
      summary:
        sanitizeDisplayProse(buildRecordListSummary(local)) ||
        sanitizeDisplayProse(record.summary) ||
        '',
      basisSignals: sanitizeBasisSignals(resolveRecordSummarySignals(local), 5),
      isUnlocked: local.isUnlocked,
      updatedAt: local.updatedAt,
    }
  })

  const localOnly = localThreads
    .filter((thread) => !backendIds.has(thread.id))
    .map((thread) => threadToListItem(thread, ownerId))

  if (localOnly.length === 0) return merged

  return [...merged, ...localOnly].sort((a, b) => b.updatedAt - a.updatedAt)
}

export const loadConsultationRecords = async (): Promise<ConsultationRecordsState> => {
  // 登录态优先按账号 owner 拉取；未登录回退匿名 owner（resolveCloudOwnerId 同源）
  const ownerId = resolveCloudOwnerId()

  if (ownerId) {
    try {
      const backendRecords = await getConsultationRecords(ownerId)

      if (backendRecords.length === 0) {
        const localThreads = await refreshReconciledLocalThreads()

        if (localThreads.length > 0) {
          return {
            mode: 'local_backend_empty_with_local',
            backendRecords: [],
            localThreads,
          }
        }

        return {
          mode: 'local_only_empty',
          backendRecords: [],
          localThreads: [],
        }
      }

      const localThreads = await refreshReconciledLocalThreads()

      return {
        mode: 'backend_ready',
        backendRecords: applyNewerLocalListOverrides(backendRecords, localThreads, ownerId),
        // 云端模式单一叙事：本机仅覆盖/补缺进 backendRecords，不另挂 localThreads
        localThreads: [],
      }
    } catch (error) {
      console.warn('Failed to load consultation records from backend, using local fallback.', error)

      const localThreads = await refreshReconciledLocalThreads()

      return {
        mode: 'local_backend_error',
        backendRecords: [],
        localThreads,
      }
    }
  }

  const localThreads = await refreshReconciledLocalThreads()

  return {
    mode: localThreads.length > 0 ? 'local_no_owner' : 'local_only_empty',
    backendRecords: [],
    localThreads,
  }
}
