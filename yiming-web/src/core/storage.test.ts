import { beforeEach, describe, expect, it } from 'vitest'

import { getItem, setItem } from './storage'
import { LEGACY_STORAGE_KEY_BY_CURRENT, StorageKeys } from './types'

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

describe('core storage key migration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('migrates legacy settings key to yiming key on read', () => {
    const legacyKey = LEGACY_STORAGE_KEY_BY_CURRENT[StorageKeys.SETTINGS]
    localStorage.setItem(legacyKey, JSON.stringify({ theme: 'dark' }))

    const result = getItem<{ theme: string }>(StorageKeys.SETTINGS)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ theme: 'dark' })
    expect(localStorage.getItem(StorageKeys.SETTINGS)).toBeTruthy()
    expect(localStorage.getItem(legacyKey)).toBeNull()
  })

  it('writes to yiming key and clears legacy twin', () => {
    const legacyKey = LEGACY_STORAGE_KEY_BY_CURRENT[StorageKeys.DIVINATION_RECORDS]
    localStorage.setItem(legacyKey, '[]')

    expect(setItem(StorageKeys.DIVINATION_RECORDS, [{ id: 1 }]).success).toBe(true)
    expect(localStorage.getItem(StorageKeys.DIVINATION_RECORDS)).toContain('"id":1')
    expect(localStorage.getItem(legacyKey)).toBeNull()
  })
})
