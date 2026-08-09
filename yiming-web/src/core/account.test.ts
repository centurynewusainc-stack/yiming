import { beforeEach, describe, expect, it } from 'vitest'
import {
  ACCOUNT_SESSION_STORAGE_KEY,
  clearAccountSession,
  getAccountOwnerId,
  getAccountSession,
  resolveCloudOwnerId,
  saveAccountSession,
  type AccountSession,
} from './account'
import { STORAGE_KEY as ANON_STORAGE_KEY } from './anonymousUser'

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

const validSession = (overrides: Partial<AccountSession> = {}): AccountSession => ({
  expiresAt: Date.now() + 60_000,
  user: { id: 'user_1', email: 'demo@example.com' },
  ...overrides,
})

describe('account session', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('persists and reads back a valid session', () => {
    saveAccountSession(validSession())

    const session = getAccountSession()
    expect(session?.user.id).toBe('user_1')
    expect(JSON.parse(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY) ?? '{}').token).toBeUndefined()
    expect(getAccountOwnerId()).toBe('user_1')
  })

  it('returns null and clears storage when the session is expired', () => {
    saveAccountSession(validSession({ expiresAt: Date.now() - 1 }))

    expect(getAccountSession()).toBeNull()
    expect(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('returns null and clears storage when the payload shape is invalid', () => {
    localStorage.setItem(ACCOUNT_SESSION_STORAGE_KEY, JSON.stringify({ expiresAt: 'invalid' }))
    expect(getAccountSession()).toBeNull()
    expect(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY)).toBeNull()

    localStorage.setItem(ACCOUNT_SESSION_STORAGE_KEY, 'not-json')
    expect(getAccountSession()).toBeNull()
    expect(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('clearAccountSession removes the persisted session', () => {
    saveAccountSession(validSession())
    clearAccountSession()

    expect(getAccountSession()).toBeNull()
    expect(getAccountOwnerId()).toBeNull()
  })
})

describe('resolveCloudOwnerId', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('prefers the account owner when logged in', () => {
    localStorage.setItem(ANON_STORAGE_KEY, 'anon_local')
    saveAccountSession(validSession())

    expect(resolveCloudOwnerId()).toBe('user_1')
  })

  it('falls back to the anonymous owner when logged out', () => {
    localStorage.setItem(ANON_STORAGE_KEY, 'anon_local')

    expect(resolveCloudOwnerId()).toBe('anon_local')
  })

  it('returns null when neither account nor anonymous owner exists', () => {
    expect(resolveCloudOwnerId()).toBeNull()
  })
})
