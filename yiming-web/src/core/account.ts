import { getAnonymousUserId } from './anonymousUser'

export const ACCOUNT_SESSION_STORAGE_KEY = 'yiming-account-session'

export interface AccountUser {
  id: string
  email: string
  createdAt?: number
  lastLoginAt?: number
  boundAnonymousOwnerIds?: string[]
}

export interface AccountSession {
  expiresAt: number
  user: AccountUser
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const isValidSessionShape = (value: unknown): value is AccountSession => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const session = value as Partial<AccountSession>
  return (
    typeof session.expiresAt === 'number' &&
    Number.isFinite(session.expiresAt) &&
    Boolean(session.user) &&
    typeof session.user === 'object' &&
    isNonEmptyString((session.user as AccountUser).id) &&
    isNonEmptyString((session.user as AccountUser).email)
  )
}

/** node 测试环境无 localStorage；与 getApiBase 的 typeof window 判定同源防御 */
const getStorage = (): Storage | null => (typeof localStorage === 'undefined' ? null : localStorage)

/** 读取本机账号会话；过期或形状非法即清除并返回 null */
export const getAccountSession = (): AccountSession | null => {
  const storage = getStorage()
  if (!storage) return null

  const raw = storage.getItem(ACCOUNT_SESSION_STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isValidSessionShape(parsed)) {
      storage.removeItem(ACCOUNT_SESSION_STORAGE_KEY)
      return null
    }

    if (parsed.expiresAt <= Date.now()) {
      storage.removeItem(ACCOUNT_SESSION_STORAGE_KEY)
      return null
    }

    return parsed
  } catch {
    storage.removeItem(ACCOUNT_SESSION_STORAGE_KEY)
    return null
  }
}

export const saveAccountSession = (session: AccountSession): void => {
  getStorage()?.setItem(ACCOUNT_SESSION_STORAGE_KEY, JSON.stringify(session))
}

export const clearAccountSession = (): void => {
  getStorage()?.removeItem(ACCOUNT_SESSION_STORAGE_KEY)
}

/** 登录态下的云端 owner；未登录为 null */
export const getAccountOwnerId = (): string | null => getAccountSession()?.user.id ?? null

/** 云端数据 owner 单一来源：登录态优先账号 id，否则回退匿名 id */
export const resolveCloudOwnerId = (): string | null => getAccountOwnerId() ?? getAnonymousUserId()
