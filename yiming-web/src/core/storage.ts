import type { StorageResult } from './types'
import { LEGACY_STORAGE_KEY_BY_CURRENT, StorageKeys } from './types'

type KeyPair = Readonly<{ current: string; legacy?: string }>

const storageError = (fallback: string, error: unknown): string =>
  error instanceof Error && error.message ? error.message : fallback

const keysFor = (key: string | StorageKeys): KeyPair => {
  const current = String(key)
  if (!Object.values(StorageKeys).includes(current as StorageKeys)) return { current }
  return {
    current,
    legacy: LEGACY_STORAGE_KEY_BY_CURRENT[current as StorageKeys],
  }
}

const encode = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value)

const decode = <T>(raw: string): T => {
  try {
    return JSON.parse(raw) as T
  } catch {
    return raw as T
  }
}

export function isStorageAvailable(): boolean {
  const probe = `__yiming_storage_probe_${Date.now()}__`
  try {
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function getItem<T = unknown>(key: string | StorageKeys): StorageResult<T> {
  if (!isStorageAvailable()) return { success: false, error: '本地存储不可用' }

  try {
    const pair = keysFor(key)
    let raw = localStorage.getItem(pair.current)

    if (raw === null && pair.legacy) {
      const legacyRaw = localStorage.getItem(pair.legacy)
      if (legacyRaw !== null) {
        localStorage.setItem(pair.current, legacyRaw)
        localStorage.removeItem(pair.legacy)
        raw = legacyRaw
      }
    }

    return raw === null
      ? { success: true, data: undefined }
      : { success: true, data: decode<T>(raw) }
  } catch (error) {
    return { success: false, error: storageError('获取数据失败', error) }
  }
}

export function setItem<T = unknown>(key: string | StorageKeys, value: T): StorageResult<void> {
  if (!isStorageAvailable()) return { success: false, error: '本地存储不可用' }

  try {
    const pair = keysFor(key)
    localStorage.setItem(pair.current, encode(value))
    if (pair.legacy) localStorage.removeItem(pair.legacy)
    return { success: true }
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      return { success: false, error: '存储空间已满，请清理数据后重试' }
    }
    return { success: false, error: storageError('存储数据失败', error) }
  }
}

export function removeItem(key: string | StorageKeys): StorageResult<void> {
  if (!isStorageAvailable()) return { success: false, error: '本地存储不可用' }

  try {
    const pair = keysFor(key)
    localStorage.removeItem(pair.current)
    if (pair.legacy) localStorage.removeItem(pair.legacy)
    return { success: true }
  } catch (error) {
    return { success: false, error: storageError('删除数据失败', error) }
  }
}

export function clearAllAppData(): StorageResult<void> {
  if (!isStorageAvailable()) return { success: false, error: '本地存储不可用' }

  const failures: string[] = []
  for (const key of Object.values(StorageKeys)) {
    const result = removeItem(key)
    if (!result.success) failures.push(key)
  }

  return failures.length === 0
    ? { success: true }
    : { success: false, error: `以下键删除失败: ${failures.join(', ')}` }
}

export function getStorageInfo(): {
  isAvailable: boolean
  used: number
  total: number
  percentage: number
} {
  if (!isStorageAvailable()) return { isAvailable: false, used: 0, total: 0, percentage: 0 }

  try {
    let used = 0
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (key) used += key.length + (localStorage.getItem(key)?.length ?? 0)
    }
    const total = 5 * 1024 * 1024
    return {
      isAvailable: true,
      used,
      total,
      percentage: Math.round((used / total) * 10_000) / 100,
    }
  } catch {
    return { isAvailable: true, used: 0, total: 0, percentage: 0 }
  }
}

export function setMultipleItems(items: Record<string, unknown>): StorageResult<void> {
  const failures = Object.entries(items)
    .filter(([key, value]) => !setItem(key, value).success)
    .map(([key]) => key)

  return failures.length === 0
    ? { success: true }
    : { success: false, error: `以下键设置失败: ${failures.join(', ')}` }
}

export function getMultipleItems<T = unknown>(keys: string[]): StorageResult<Record<string, T>> {
  const data: Record<string, T> = {}
  const failures: string[] = []

  for (const key of keys) {
    const result = getItem<T>(key)
    if (!result.success) failures.push(key)
    else if (result.data !== undefined) data[key] = result.data
  }

  return failures.length === 0
    ? { success: true, data }
    : { success: false, data, error: `以下键获取失败: ${failures.join(', ')}` }
}
