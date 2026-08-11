import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { DivinationRecord, Master, Settings } from '../types'
import { DEFAULT_SETTINGS, saveSettings } from './settings'
import type { StorageResult } from './types'

interface AppStore {
  settings: Settings
  loading: boolean
  error: string | null
  selectedMaster: Master | null
  availableMasters: Master[]
  currentGame: string | null
  gameHistory: DivinationRecord[]
  setApiKey: (apiKey: string) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  resetSettings: () => void
  updateSettings: (settings: Partial<Settings>) => Promise<StorageResult<void>>
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearError: () => void
  setSelectedMaster: (master: Master | null) => void
  setAvailableMasters: (masters: Master[]) => void
  initializeDefaultMaster: () => void
  setCurrentGame: (gameId: string | null) => void
  addToHistory: (record: DivinationRecord) => void
  clearHistory: () => void
}

const fallbackAdvisor: Master = Object.freeze({
  id: 'zhouwenwang',
  name: '河洛先生',
  description: '重视卦理结构与证据边界，以平和方式梳理问题中的变化与选择',
  prompt: '你是河洛先生，一位严谨的传统术数顾问。请区分确定的排盘结果、传统解释与现实建议，不夸大吉凶，不声称能够确定预测未来。',
})

export const APP_STORE_KEY = 'yiming-app-store'
const legacyStoreKey = 'zhouwenwang-app-store'

const migrateLegacyStore = () => {
  try {
    const oldValue = localStorage.getItem(legacyStoreKey)
    if (!oldValue) return
    if (!localStorage.getItem(APP_STORE_KEY)) localStorage.setItem(APP_STORE_KEY, oldValue)
    localStorage.removeItem(legacyStoreKey)
  } catch {
    // Private browsing or restricted storage must not prevent application startup.
  }
}

if (typeof localStorage !== 'undefined') migrateLegacyStore()

const failed = (error: unknown): StorageResult<void> => ({
  success: false,
  error: error instanceof Error ? error.message : '更新设置失败',
})

export const useAppStore = create<AppStore>()(persist((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loading: false,
  error: null,
  selectedMaster: fallbackAdvisor,
  availableMasters: [],
  currentGame: null,
  gameHistory: [],

  setApiKey: (apiKey) => set(({ settings }) => ({ settings: { ...settings, apiKey } })),
  setSidebarCollapsed: (sidebarCollapsed) => set(({ settings }) => ({ settings: { ...settings, sidebarCollapsed } })),
  toggleSidebar: () => set(({ settings }) => ({ settings: { ...settings, sidebarCollapsed: !settings.sidebarCollapsed } })),
  resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
  updateSettings: async (patch) => {
    try {
      const next = { ...get().settings, ...patch }
      const result = saveSettings(next)
      if (result.success) set({ settings: next })
      return result
    } catch (error) {
      return failed(error)
    }
  },

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  setSelectedMaster: (selectedMaster) => set({ selectedMaster }),
  setAvailableMasters: (availableMasters) => set({ availableMasters }),
  initializeDefaultMaster: () => {
    const { selectedMaster, availableMasters } = get()
    if (selectedMaster && (availableMasters.length === 0 || availableMasters.some(({ id }) => id === selectedMaster.id))) return
    set({ selectedMaster: availableMasters.find(({ id }) => id === fallbackAdvisor.id) ?? fallbackAdvisor })
  },

  setCurrentGame: (currentGame) => set({ currentGame }),
  addToHistory: (record) => set(({ gameHistory }) => ({ gameHistory: [record, ...gameHistory].slice(0, 100) })),
  clearHistory: () => set({ gameHistory: [] }),
}), {
  name: APP_STORE_KEY,
  storage: createJSONStorage(() => localStorage),
  partialize: ({ settings, selectedMaster, gameHistory }) => ({ settings, selectedMaster, gameHistory }),
  onRehydrateStorage: () => (state) => {
    if (state && !state.selectedMaster) state.selectedMaster = fallbackAdvisor
  },
}))

export const useSettings = () => ({
  settings: useAppStore((state) => state.settings),
  setApiKey: useAppStore((state) => state.setApiKey),
  setSidebarCollapsed: useAppStore((state) => state.setSidebarCollapsed),
  toggleSidebar: useAppStore((state) => state.toggleSidebar),
  resetSettings: useAppStore((state) => state.resetSettings),
})

export const useUI = () => ({
  loading: useAppStore((state) => state.loading),
  error: useAppStore((state) => state.error),
  setLoading: useAppStore((state) => state.setLoading),
  setError: useAppStore((state) => state.setError),
  clearError: useAppStore((state) => state.clearError),
})

export const useMaster = () => ({
  selectedMaster: useAppStore((state) => state.selectedMaster),
  availableMasters: useAppStore((state) => state.availableMasters),
  setSelectedMaster: useAppStore((state) => state.setSelectedMaster),
  setAvailableMasters: useAppStore((state) => state.setAvailableMasters),
  initializeDefaultMaster: useAppStore((state) => state.initializeDefaultMaster),
})

export const useGame = () => ({
  currentGame: useAppStore((state) => state.currentGame),
  gameHistory: useAppStore((state) => state.gameHistory),
  setCurrentGame: useAppStore((state) => state.setCurrentGame),
  addToHistory: useAppStore((state) => state.addToHistory),
  clearHistory: useAppStore((state) => state.clearHistory),
})

export const useStore = () => ({
  settings: useAppStore((state) => state.settings),
  updateSettings: useAppStore((state) => state.updateSettings),
  setApiKey: useAppStore((state) => state.setApiKey),
  setSidebarCollapsed: useAppStore((state) => state.setSidebarCollapsed),
  toggleSidebar: useAppStore((state) => state.toggleSidebar),
  resetSettings: useAppStore((state) => state.resetSettings),
})
