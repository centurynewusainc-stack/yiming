import type { ComponentType } from 'react'

export type AIProvider = 'ark' | 'openai'

export type DivinationRecordData = object & {
  originalHexagram?: string
  hasChangingLines?: boolean
  title?: string
}

export type DivinationMasterInfo = Pick<Master, 'id' | 'name' | 'description'>

export interface DivinationRecord {
  id: string
  type: string
  timestamp: number
  data: DivinationRecordData
  master: DivinationMasterInfo | null
  analysis?: string
}

export interface Master {
  id: string
  name: string
  description: string
  prompt: string
  icon?: string
  dynasty?: string
}

export interface Game {
  id: string
  name: string
  path: string
  component?: ComponentType<unknown>
  generateData?: () => unknown
  icon?: ComponentType<{ size?: number }>
  description?: string
  order?: number
  hidden?: boolean
}

export interface Settings {
  apiKey: string
  sidebarCollapsed: boolean
  serverUrl?: string
  provider: AIProvider
  baseURL: string
  model: string
}

export interface APIResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

export interface AppState {
  selectedMaster: Master | null
  settings: Settings
  loading: boolean
  error: string | null
}
