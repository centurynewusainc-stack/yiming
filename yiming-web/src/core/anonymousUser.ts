export const STORAGE_KEY = 'yiming-anon-user-id'
/** 兼容旧版本机 key，读取时迁移到 STORAGE_KEY */
export const LEGACY_STORAGE_KEY = 'zhouwenwang-anon-user-id'

export const createId = (): string => `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

export const getAnonymousUserId = (): string | null => {
  const current = localStorage.getItem(STORAGE_KEY)
  if (current && current.trim().length > 0) return current

  const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
  if (legacy && legacy.trim().length > 0) {
    localStorage.setItem(STORAGE_KEY, legacy)
    localStorage.removeItem(LEGACY_STORAGE_KEY)
    return legacy
  }

  return null
}

export const setAnonymousUserId = (id: string): void => {
  localStorage.setItem(STORAGE_KEY, id)
  localStorage.removeItem(LEGACY_STORAGE_KEY)
}

export const ensureAnonymousUserId = (): string => {
  const existing = getAnonymousUserId()
  if (existing) {
    return existing
  }

  const id = createId()
  setAnonymousUserId(id)
  return id
}
