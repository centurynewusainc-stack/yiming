import type { Settings } from '../types'
import { DEEPSEEK_CONFIG } from '../masters/config'
import { getDefaultServerUrl } from '../utils/url'
import { forceCleanAllHistory, getAllRecords } from './history'
import { clearAllAppData, getItem, setItem } from './storage'
import { StorageKeys, type StorageResult } from './types'

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  apiKey: '',
  sidebarCollapsed: false,
  serverUrl: getDefaultServerUrl(),
  provider: 'ark',
  baseURL: DEEPSEEK_CONFIG.ENDPOINTS.BASE_URL,
  model: '',
})

const failure = <T>(error: unknown, data?: T): StorageResult<T> => ({
  success: false,
  error: error instanceof Error ? error.message : String(error || '未知错误'),
  ...(data === undefined ? {} : { data }),
})

const success = <T>(data?: T): StorageResult<T> => ({
  success: true,
  ...(data === undefined ? {} : { data }),
})

export function validateSettings(value: unknown): value is Settings {
  if (value === null || typeof value !== 'object') return false
  const item = value as Partial<Record<keyof Settings, unknown>>
  if (typeof item.apiKey !== 'string' || typeof item.sidebarCollapsed !== 'boolean') return false
  if (item.serverUrl !== undefined && typeof item.serverUrl !== 'string') return false
  if (item.provider !== undefined && item.provider !== 'ark' && item.provider !== 'openai') return false
  if (item.baseURL !== undefined && typeof item.baseURL !== 'string') return false
  return item.model === undefined || typeof item.model === 'string'
}

export function loadSettings(): StorageResult<Settings> {
  const stored = getItem<Settings>(StorageKeys.SETTINGS)
  if (!stored.success) return failure(stored.error, DEFAULT_SETTINGS)
  if (!stored.data) return success(DEFAULT_SETTINGS)
  if (!validateSettings(stored.data)) return failure('设置格式无效', DEFAULT_SETTINGS)
  return success({ ...DEFAULT_SETTINGS, ...stored.data })
}

export function saveSettings(settings: Settings): StorageResult<void> {
  if (!validateSettings(settings)) return failure('设置格式无效')
  const written = setItem(StorageKeys.SETTINGS, settings)
  return written.success ? success() : failure(written.error)
}

export function resetSettings(): StorageResult<Settings> {
  const written = saveSettings(DEFAULT_SETTINGS)
  return written.success ? success(DEFAULT_SETTINGS) : failure(written.error, DEFAULT_SETTINGS)
}

export function validateApiKey(apiKey: string): boolean {
  const normalized = typeof apiKey === 'string' ? apiKey.trim() : ''
  return normalized.length >= 10 && /^[A-Za-z0-9_-]+$/u.test(normalized)
}

const updateStoredSettings = (change: (current: Settings) => Settings): StorageResult<Settings> => {
  const current = loadSettings().data ?? DEFAULT_SETTINGS
  const next = change(current)
  const written = saveSettings(next)
  return written.success ? success(next) : failure(written.error, current)
}

export const updateApiKey = (apiKey: string) => updateStoredSettings((current) => ({ ...current, apiKey: apiKey.trim() }))
export const toggleSidebarCollapsed = () => updateStoredSettings((current) => ({ ...current, sidebarCollapsed: !current.sidebarCollapsed }))

const historicalStorageKeys = [
  'divination-history', 'zhouwenwang-history', 'yiming-history', 'divination_history',
  'zhouwenwang_records', 'yiming_records', 'history', 'records',
]

const discoverAppKeys = () => {
  const keys = new Set(historicalStorageKeys)
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (key && (key.startsWith('zhouwenwang') || key.startsWith('yiming') || key.includes('divination'))) keys.add(key)
  }
  return [...keys]
}

export async function clearAllData(): Promise<StorageResult<void>> {
  const errors: string[] = []
  const storageResult = clearAllAppData()
  if (!storageResult.success) errors.push(storageResult.error)
  const historyResult = await forceCleanAllHistory()
  if (!historyResult.success) errors.push(historyResult.error || '历史记录清除失败')
  try {
    discoverAppKeys().forEach((key) => localStorage.removeItem(key))
  } catch (error) {
    errors.push(error instanceof Error ? error.message : '无法清理浏览器存储')
  }
  return errors.length > 0 ? failure(`部分数据清除失败: ${errors.join(', ')}`) : success()
}

type SettingsExport = { settings: Settings; exportTime: string; version: '1.0.0' }

export function exportSettings(): StorageResult<string> {
  const loaded = loadSettings()
  if (!loaded.success || !loaded.data) return failure(loaded.error || '无法加载设置数据')
  const payload: SettingsExport = { settings: loaded.data, exportTime: new Date().toISOString(), version: '1.0.0' }
  return success(JSON.stringify(payload, null, 2))
}

export function importSettings(jsonString: string): StorageResult<Settings> {
  try {
    const parsed = JSON.parse(jsonString) as { settings?: unknown }
    if (!validateSettings(parsed.settings)) return failure('导入的设置数据无效')
    const normalized = { ...DEFAULT_SETTINGS, ...parsed.settings }
    const written = saveSettings(normalized)
    return written.success ? success(normalized) : failure(written.error, DEFAULT_SETTINGS)
  } catch (error) {
    return failure(error, DEFAULT_SETTINGS)
  }
}

export async function exportDivinationRecords(): Promise<StorageResult<string>> {
  try {
    const records = await getAllRecords()
    return success(JSON.stringify({
      records,
      totalCount: records.length,
      exportTime: new Date().toISOString(),
      version: '1.0.0',
      description: '易明咨询记录导出文件',
    }, null, 2))
  } catch (error) {
    return failure(error)
  }
}
