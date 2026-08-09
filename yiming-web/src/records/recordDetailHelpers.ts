import { resolveCloudOwnerId } from '../core/account'
import { getConsultationThread } from '../consultation/storage'
import type { ConsultationThread } from '../consultation/types'
import { getConsultationRecordDetail, type ConsultationDetailRecord } from './recordApi'

export interface ConsultationRecordDetailState {
  mode: 'loading' | 'backend_ready' | 'local_backend_error' | 'local_no_owner' | 'not_found'
  backendRecord: ConsultationDetailRecord | null
  localThread: ConsultationThread | null
}

const createLocalState = (
  localThread: ConsultationThread | null,
  modeWhenThreadExists: 'local_backend_error' | 'local_no_owner',
): ConsultationRecordDetailState => ({
  mode: localThread ? modeWhenThreadExists : 'not_found',
  backendRecord: null,
  localThread,
})

export const loadConsultationRecordDetail = async (threadId?: string): Promise<ConsultationRecordDetailState> => {
  if (!threadId) {
    return {
      mode: 'not_found',
      backendRecord: null,
      localThread: null,
    }
  }

  // 登录态优先按账号 owner 拉取；未登录回退匿名 owner（resolveCloudOwnerId 同源）
  const ownerId = resolveCloudOwnerId()

  if (ownerId) {
    try {
      const backendRecord = await getConsultationRecordDetail(ownerId, threadId)
      const localThread = getConsultationThread(threadId)

      // 本机刚解锁/换法且 sync 尚未落盘时，云端可能仍是旧锁定摘要；优先展示更新的本机记录
      // 本机已解锁而云端仍锁定时也优先本机（解锁单调，不限同戳）
      // 本机已有追问且版本不落后：云端 detail 不含 messages，否则追问历史会丢
      if (
        localThread &&
        (localThread.updatedAt > backendRecord.updatedAt ||
          (localThread.isUnlocked && !backendRecord.isUnlocked) ||
          // 云端 detail 不含 messages：本机已有追问时优先本机，避免晚到 sync 盖掉未落盘追问
          localThread.messages.length > 0 ||
          (localThread.recommendation.method !== backendRecord.method &&
            localThread.updatedAt >= backendRecord.updatedAt))
      ) {
        return createLocalState(localThread, 'local_no_owner')
      }

      return {
        mode: 'backend_ready',
        backendRecord,
        // 云端详情单一叙事：不携带本机 thread，避免后续 UI 误混
        localThread: null,
      }
    } catch {
      return createLocalState(getConsultationThread(threadId), 'local_backend_error')
    }
  }

  return createLocalState(getConsultationThread(threadId), 'local_no_owner')
}
