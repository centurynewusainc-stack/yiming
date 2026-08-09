import { beforeEach, describe, expect, it } from 'vitest'
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  ensureAnonymousUserId,
  getAnonymousUserId,
  setAnonymousUserId,
} from './anonymousUser'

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

describe('anonymous user bootstrap', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('creates and persists an anonymous user id under yiming key', () => {
    const id = ensureAnonymousUserId()

    expect(id).toMatch(/^anon_/)
    expect(getAnonymousUserId()).toBe(id)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(id)
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
  })

  it('migrates legacy zhouwenwang anon id to yiming key', () => {
    localStorage.setItem(LEGACY_STORAGE_KEY, 'anon_legacy_demo')

    expect(getAnonymousUserId()).toBe('anon_legacy_demo')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('anon_legacy_demo')
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
  })

  it('clears legacy key when writing a new id', () => {
    localStorage.setItem(LEGACY_STORAGE_KEY, 'anon_stale')
    setAnonymousUserId('anon_fresh')

    expect(localStorage.getItem(STORAGE_KEY)).toBe('anon_fresh')
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
  })
})
