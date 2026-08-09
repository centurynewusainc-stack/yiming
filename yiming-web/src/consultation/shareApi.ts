import { resolveCloudOwnerId } from '../core/account'
import { getAnonymousUserId, setAnonymousUserId } from '../core/anonymousUser'
import { buildShareSnapshotPayload, type ShareSnapshotPayload } from './share'
import { reconcileStaleBaziConsultationThread } from './service'
import { getConsultationThread } from './storage'
import type { ConsultationThread } from './types'

export const getApiBase = (): string => {
  if (typeof window === 'undefined' || !window.location) {
    return 'http://localhost:3001/api'
  }

  const { hostname, origin } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:3001/api`
  }

  return `${origin}/api`
}

export interface AnonymousUserRecord {
  id: string
  createdAt: number
  lastActiveAt: number
}

export interface ShareSnapshotRecord extends ShareSnapshotPayload {
  id: string
  createdAt: number
  expiresAt: number | null
}

export interface ShareSnapshotCreateResult {
  id: string
  sharePath: string
  expiresAt: number
}

export class ShareApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ShareApiError'
    this.status = status
  }
}

const readErrorMessage = async (response: Response, fallbackMessage: string): Promise<string> => {
  try {
    const data = await response.json() as { error?: string }
    if (typeof data.error === 'string' && data.error.trim().length > 0) {
      return data.error
    }
  } catch {
    // Ignore parse errors and fall back to a stable UI message.
  }

  return fallbackMessage
}

export const createAnonymousUser = async (): Promise<AnonymousUserRecord> => {
  const response = await fetch(`${getApiBase()}/anonymous-users`, { method: 'POST' })

  if (!response.ok) {
    throw new ShareApiError(await readErrorMessage(response, '匿名用户创建失败'), response.status)
  }

  return response.json()
}

export const createShareSnapshot = async (
  ownerId: string,
  threadId: string,
  snapshot: ShareSnapshotPayload,
  expiresInDays: 1 | 7 | 30 = 7,
): Promise<ShareSnapshotCreateResult> => {
  const response = await fetch(`${getApiBase()}/share-snapshots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ ownerId, threadId, snapshot, expiresInDays }),
  })

  if (!response.ok) {
    throw new ShareApiError(await readErrorMessage(response, '分享快照创建失败'), response.status)
  }

  return response.json()
}

export const getShareSnapshot = async (snapshotId: string): Promise<ShareSnapshotRecord> => {
  const response = await fetch(`${getApiBase()}/share-snapshots/${snapshotId}`)

  if (!response.ok) {
    throw new ShareApiError(await readErrorMessage(response, '分享快照不存在'), response.status)
  }

  return response.json()
}

export const ensureAnonymousShareOwnerId = async (): Promise<string> => {
  const existingId = getAnonymousUserId()
  if (existingId) {
    return existingId
  }

  const user = await createAnonymousUser()
  setAnonymousUserId(user.id)
  return user.id
}

const resolveFreshThreadForShare = async (thread: ConsultationThread): Promise<ConsultationThread> =>
  (await reconcileStaleBaziConsultationThread(thread.id)) ??
  getConsultationThread(thread.id) ??
  thread

/** 异步 ensure owner 完成后重读本机，与对账结果取 updatedAt 较新者 */
const pickFreshestThreadForShare = (thread: ConsultationThread, reconciled: ConsultationThread): ConsultationThread => {
  const stored = getConsultationThread(thread.id)
  if (!stored) return reconciled
  return stored.updatedAt >= reconciled.updatedAt ? stored : reconciled
}

export const createPublicShareSnapshot = async (thread: ConsultationThread, expiresInDays: 1 | 7 | 30 = 7): Promise<ShareSnapshotCreateResult> => {
  // 分享前先对账八字跳过态，避免补档后仍固化「待补全」公开快照
  const reconciled = await resolveFreshThreadForShare(thread)
  // 登录态分享挂到账号 owner；未登录回退匿名 owner（resolveCloudOwnerId 同源）
  let ownerId = resolveCloudOwnerId() ?? await ensureAnonymousShareOwnerId()
  const freshThread = pickFreshestThreadForShare(thread, reconciled)
  const snapshot = buildShareSnapshotPayload(freshThread)

  try {
    return await createShareSnapshot(ownerId, freshThread.id, snapshot, expiresInDays)
  } catch (error) {
    if (!(error instanceof ShareApiError) || error.status !== 404) {
      throw error
    }

    const user = await createAnonymousUser()
    setAnonymousUserId(user.id)
    ownerId = user.id
    const retriedThread = pickFreshestThreadForShare(thread, reconciled)
    const retriedSnapshot = buildShareSnapshotPayload(retriedThread)
    return createShareSnapshot(ownerId, retriedThread.id, retriedSnapshot, expiresInDays)
  }
}

export const revokeShareSnapshot = async (snapshotId: string): Promise<void> => {
  const ownerId = resolveCloudOwnerId() ?? getAnonymousUserId()
  if (!ownerId) throw new ShareApiError('分享所有者不存在', 401)
  const response = await fetch(`${getApiBase()}/share-snapshots/${encodeURIComponent(snapshotId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ownerId }),
  })
  if (!response.ok && response.status !== 404) {
    throw new ShareApiError(await readErrorMessage(response, '撤销分享失败'), response.status)
  }
}

const ownerRequestSuffix = (): string => {
  const ownerId = resolveCloudOwnerId() ?? getAnonymousUserId()
  return ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : ''
}

/** 读取当前账号或本机匿名身份创建的分享。 */
export const listShareSnapshots = async (): Promise<ShareSnapshotRecord[]> => {
  if (!resolveCloudOwnerId() && !getAnonymousUserId()) return []
  const response = await fetch(`${getApiBase()}/share-snapshots${ownerRequestSuffix()}`, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new ShareApiError(await readErrorMessage(response, '分享档案读取失败'), response.status)
  }
  return response.json()
}

/** 从此刻起重新设置分享有效期。 */
export const updateShareSnapshotExpiry = async (
  snapshotId: string,
  expiresInDays: 1 | 7 | 30,
): Promise<ShareSnapshotRecord> => {
  const ownerId = resolveCloudOwnerId() ?? getAnonymousUserId()
  const response = await fetch(`${getApiBase()}/share-snapshots/${encodeURIComponent(snapshotId)}/expiry`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...(ownerId ? { ownerId } : {}), expiresInDays }),
  })
  if (!response.ok) {
    throw new ShareApiError(await readErrorMessage(response, '分享有效期更新失败'), response.status)
  }
  return response.json()
}
