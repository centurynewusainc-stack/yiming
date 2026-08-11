import type { Settings } from '../types'

export enum StorageKeys {
  SETTINGS = 'yiming_settings',
  DIVINATION_RECORDS = 'yiming_records',
  SELECTED_MASTER = 'yiming_selected_master',
  USER_PREFERENCES = 'yiming_preferences',
}

export const LEGACY_STORAGE_KEY_BY_CURRENT: Record<StorageKeys, string> = {
  [StorageKeys.SETTINGS]: 'zhouwenwang_settings',
  [StorageKeys.DIVINATION_RECORDS]: 'zhouwenwang_records',
  [StorageKeys.SELECTED_MASTER]: 'zhouwenwang_selected_master',
  [StorageKeys.USER_PREFERENCES]: 'zhouwenwang_preferences',
}

export type StorageResult<T = unknown> =
  | { success: true; data?: T; error?: never }
  | { success: false; data?: T; error: string }

export interface HistoryQueryOptions {
  type?: string
  master?: string
  startDate?: number
  endDate?: number
  limit?: number
  sortBy?: 'timestamp' | 'type' | 'master'
  sortOrder?: 'asc' | 'desc'
}

export interface HistoryStats {
  total: number
  byType: Record<string, number>
  byMaster: Record<string, number>
  earliest?: number
  latest?: number
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto'
  language: 'zh-CN' | 'en-US'
  animations: boolean
  soundEffects: boolean
  autoSaveInterval: number
  historyRetentionDays: number
}

export interface AppConfig {
  version: string
  api: { arkEndpoint: string; timeout: number; retryCount: number }
  defaults: { settings: Settings; preferences: UserPreferences }
}

export enum CoreError {
  STORAGE_NOT_AVAILABLE = 'STORAGE_NOT_AVAILABLE',
  INVALID_DATA_FORMAT = 'INVALID_DATA_FORMAT',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface OperationLog {
  id: string
  type: 'create' | 'read' | 'update' | 'delete'
  target: string
  timestamp: number
  success: boolean
  error?: string
  metadata?: Record<string, unknown>
}
