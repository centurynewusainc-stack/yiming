import {
  clearAccountSession,
  getAccountSession,
  saveAccountSession,
  type AccountUser,
} from '../core/account'
import { getAnonymousUserId } from '../core/anonymousUser'

const getApiBase = (): string => {
  if (typeof window === 'undefined' || !window.location) {
    return 'http://localhost:3001/api'
  }

  const { hostname, origin } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:3001/api`
  }

  return `${origin}/api`
}

export interface AuthResult {
  user: AccountUser
  /** 注册/登录携带匿名 owner 时返回绑定迁移计数 */
  migratedConsultations?: number
  migratedSnapshots?: number
}

export class AuthApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
  }
}

const readErrorMessage = async (response: Response, fallbackMessage: string): Promise<string> => {
  try {
    const data = (await response.json()) as { error?: string }
    if (typeof data.error === 'string' && data.error.trim().length > 0) {
      return data.error
    }
  } catch {
    // 解析失败时回退稳定文案
  }

  return fallbackMessage
}

interface AuthApiResponse {
  user: AccountUser
  expiresAt: number
  migratedConsultations?: number
  migratedSnapshots?: number
}

const requestAuth = async (
  path: 'register' | 'login',
  email: string,
  password: string,
): Promise<AuthResult> => {
  const anonymousOwnerId = getAnonymousUserId()
  const response = await fetch(`${getApiBase()}/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      email,
      password,
      ...(anonymousOwnerId ? { anonymousOwnerId } : {}),
    }),
  })

  if (!response.ok) {
    throw new AuthApiError(
      await readErrorMessage(response, path === 'register' ? '注册失败，请稍后重试' : '登录失败，请稍后重试'),
      response.status,
    )
  }

  const data = (await response.json()) as AuthApiResponse
  saveAccountSession({ expiresAt: data.expiresAt, user: data.user })

  return {
    user: data.user,
    ...(typeof data.migratedConsultations === 'number'
      ? { migratedConsultations: data.migratedConsultations }
      : {}),
    ...(typeof data.migratedSnapshots === 'number' ? { migratedSnapshots: data.migratedSnapshots } : {}),
  }
}

/** 注册并自动绑定本机匿名数据 */
export const registerAccount = (email: string, password: string): Promise<AuthResult> =>
  requestAuth('register', email, password)

/** 登录并自动绑定本机匿名数据 */
export const loginAccount = (email: string, password: string): Promise<AuthResult> =>
  requestAuth('login', email, password)

/** 登出：尽力通知后端注销会话，本机会话一定清除 */
export const logoutAccount = async (): Promise<void> => {
  clearAccountSession()

  try {
    await fetch(`${getApiBase()}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
  } catch {
    // 网络失败不影响本机登出
  }
}

/** 校验当前会话；401 时清除本机会话并返回 null */
export const fetchCurrentAccount = async (): Promise<AccountUser | null> => {
  const session = getAccountSession()
  if (!session) return null

  try {
    const response = await fetch(`${getApiBase()}/auth/me`, {
      credentials: 'include',
    })

    if (response.status === 401) {
      clearAccountSession()
      return null
    }

    if (!response.ok) {
      throw new AuthApiError(await readErrorMessage(response, '账号状态校验失败'), response.status)
    }

    const data = (await response.json()) as { user: AccountUser }
    saveAccountSession({ ...session, user: data.user })
    return data.user
  } catch (error) {
    if (error instanceof AuthApiError) throw error
    // 网络错误时保留本机会话，按未校验处理
    return null
  }
}

/** 把本机匿名 owner 的云端数据绑定到当前账号；幂等 */
export const bindAnonymousDataToAccount = async (): Promise<{
  migratedConsultations: number
  migratedSnapshots: number
} | null> => {
  const session = getAccountSession()
  const anonymousOwnerId = getAnonymousUserId()
  if (!session || !anonymousOwnerId) return null

  const response = await fetch(`${getApiBase()}/auth/bind-anonymous`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ anonymousOwnerId }),
  })

  if (response.status === 401) {
    clearAccountSession()
    throw new AuthApiError('登录状态已失效，请重新登录', 401)
  }

  if (!response.ok) {
    throw new AuthApiError(await readErrorMessage(response, '匿名数据绑定失败'), response.status)
  }

  return response.json()
}

/** 导出当前账号在可信数据模式下保存的全部数据。 */
export const exportAccountData = async (): Promise<Record<string, unknown>> => {
  const response = await fetch(`${getApiBase()}/account/export`, {
    credentials: 'include',
  })

  if (response.status === 401) {
    clearAccountSession()
    throw new AuthApiError('登录状态已失效，请重新登录', 401)
  }
  if (!response.ok) {
    throw new AuthApiError(await readErrorMessage(response, '账号数据导出失败'), response.status)
  }
  return response.json()
}

/** 删除当前账号及其私有数据；成功后清除本机会话。 */
export const deleteAccount = async (): Promise<void> => {
  const response = await fetch(`${getApiBase()}/account`, {
    method: 'DELETE',
    credentials: 'include',
  })

  if (response.status === 401) {
    clearAccountSession()
    throw new AuthApiError('登录状态已失效，请重新登录', 401)
  }
  if (!response.ok) {
    throw new AuthApiError(await readErrorMessage(response, '账号删除失败'), response.status)
  }
  clearAccountSession()
}
