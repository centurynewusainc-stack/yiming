import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getAccountSession,
  saveAccountSession,
} from '../core/account'
import { STORAGE_KEY as ANON_STORAGE_KEY } from '../core/anonymousUser'
import {
  AuthApiError,
  bindAnonymousDataToAccount,
  fetchCurrentAccount,
  deleteAccount,
  exportAccountData,
  loginAccount,
  logoutAccount,
  registerAccount,
} from './authApi'

const createLocalStorage = (): Storage => {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: createLocalStorage(),
  configurable: true,
})

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const authPayload = {
  user: { id: 'user_1', email: 'demo@example.com', boundAnonymousOwnerIds: ['anon_local'] },
  expiresAt: Date.now() + 60_000,
}

describe('authApi', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('registers with the local anonymous owner and persists the session', async () => {
    localStorage.setItem(ANON_STORAGE_KEY, 'anon_local')
    fetchMock.mockResolvedValue(jsonResponse({ ...authPayload, migratedConsultations: 2 }, 201))

    const result = await registerAccount('demo@example.com', 'password-123')

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com', password: 'password-123', anonymousOwnerId: 'anon_local' }),
      credentials: 'include',
    })
    expect(result.user.id).toBe('user_1')
    expect(result.migratedConsultations).toBe(2)
    expect(JSON.parse(localStorage.getItem('yiming-account-session') ?? '{}').token).toBeUndefined()
  })

  it('omits anonymousOwnerId when there is no local anonymous id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(authPayload, 201))

    await registerAccount('demo@example.com', 'password-123')

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com', password: 'password-123' }),
      credentials: 'include',
    })
  })

  it('logs in and surfaces server error messages', async () => {
    fetchMock.mockResolvedValue(jsonResponse(authPayload))
    const result = await loginAccount('demo@example.com', 'password-123')
    expect(result.user.email).toBe('demo@example.com')

    fetchMock.mockResolvedValue(jsonResponse({ error: '邮箱或密码不正确' }, 401))
    await expect(loginAccount('demo@example.com', 'wrong')).rejects.toMatchObject({
      name: 'AuthApiError',
      message: '邮箱或密码不正确',
      status: 401,
    })
  })

  it('logout always clears the local session and notifies the backend best-effort', async () => {
    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await logoutAccount()

    expect(getAccountSession()).toBeNull()
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })

    // 后端不可达时本机登出仍然成立
    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockRejectedValue(new TypeError('network down'))
    await logoutAccount()
    expect(getAccountSession()).toBeNull()
  })

  it('fetchCurrentAccount clears the session on 401 and returns null offline', async () => {
    expect(await fetchCurrentAccount()).toBeNull()

    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockResolvedValue(jsonResponse({ error: '登录状态已失效，请重新登录' }, 401))
    expect(await fetchCurrentAccount()).toBeNull()
    expect(getAccountSession()).toBeNull()

    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockRejectedValue(new TypeError('network down'))
    expect(await fetchCurrentAccount()).toBeNull()
    expect(getAccountSession()).not.toBeNull()
  })

  it('binds anonymous data with the current session and handles 401', async () => {
    localStorage.setItem(ANON_STORAGE_KEY, 'anon_local')
    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockResolvedValue(jsonResponse({ success: true, migratedConsultations: 1, migratedSnapshots: 0 }))

    const result = await bindAnonymousDataToAccount()

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/auth/bind-anonymous', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ anonymousOwnerId: 'anon_local' }),
    })
    expect(result?.migratedConsultations).toBe(1)

    fetchMock.mockResolvedValue(jsonResponse({ error: '登录状态已失效，请重新登录' }, 401))
    await expect(bindAnonymousDataToAccount()).rejects.toBeInstanceOf(AuthApiError)
    expect(getAccountSession()).toBeNull()
  })

  it('skips binding when logged out or when there is no anonymous id', async () => {
    expect(await bindAnonymousDataToAccount()).toBeNull()

    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    expect(await bindAnonymousDataToAccount()).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('exports account data with credentials', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ exportedAt: 123, consultations: [] }))

    await expect(exportAccountData()).resolves.toMatchObject({ exportedAt: 123 })
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/account/export', {
      credentials: 'include',
    })
  })

  it('deletes the account and clears the local session', async () => {
    saveAccountSession({ expiresAt: Date.now() + 60_000, user: authPayload.user })
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await deleteAccount()

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/account', {
      method: 'DELETE',
      credentials: 'include',
    })
    expect(getAccountSession()).toBeNull()
  })
})
