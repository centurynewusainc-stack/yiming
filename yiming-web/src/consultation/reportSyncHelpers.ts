import { resolveCloudOwnerId } from '../core/account'
import { syncConsultationRecord } from '../records/recordApi'
import { buildConsultationSyncPayload, shouldSyncConsultationThread } from './recordSync'
import { getConsultationThread } from './storage'
import { ensureAnonymousShareOwnerId } from './shareApi'
import type { ConsultationThread } from './types'

/** 异步 ensure owner 完成后重读本机，与入参取 updatedAt 较新者（与分享创建 pickFreshest 同源） */
export const pickFreshestConsultationThread = (passed: ConsultationThread): ConsultationThread => {
  const stored = getConsultationThread(passed.id)
  if (!stored) return passed
  return stored.updatedAt >= passed.updatedAt ? stored : passed
}

const syncConsultationRecordForOwner = async (thread: ConsultationThread, warningMessage: string): Promise<void> => {
  try {
    // 登录态 sync 到账号 owner；未登录回退匿名 owner（resolveCloudOwnerId 同源）
    const ownerId = resolveCloudOwnerId() ?? await ensureAnonymousShareOwnerId()
    // 异步 ensure owner 期间可能已换法/解锁/追问；落盘前重读本机，避免晚到旧态 sync 上云
    const freshest = pickFreshestConsultationThread(thread)
    if (!shouldSyncConsultationThread(freshest)) {
      return
    }
    const payload = buildConsultationSyncPayload(ownerId, freshest)
    await syncConsultationRecord(payload)
  } catch (error) {
    console.warn(warningMessage, error)
  }
}

export const syncCreatedConsultationRecord = async (thread: ConsultationThread): Promise<void> =>
  syncConsultationRecordForOwner(thread, 'Failed to sync created consultation record.')

export const syncUnlockedConsultationRecord = async (thread: ConsultationThread): Promise<void> =>
  syncConsultationRecordForOwner(thread, 'Failed to sync unlocked consultation record.')
