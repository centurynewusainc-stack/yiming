import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { DivinationRecord, Master, Settings } from '../types';
import type { StorageResult } from './types';
import { saveSettings, DEFAULT_SETTINGS } from './settings';

/**
 * 应用设置状态切片
 */
interface SettingsSlice {
  settings: Settings;
  setApiKey: (apiKey: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  resetSettings: () => void;
  updateSettings: (newSettings: Partial<Settings>) => Promise<StorageResult<void>>;
}

/**
 * UI状态切片
 */
interface UISlice {
  loading: boolean;
  error: string | null;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

/**
 * 大师状态切片
 */
interface MasterSlice {
  selectedMaster: Master | null;
  availableMasters: Master[];
  setSelectedMaster: (master: Master | null) => void;
  setAvailableMasters: (masters: Master[]) => void;
  initializeDefaultMaster: () => void;
}

/**
 * 游戏状态切片
 */
interface GameSlice {
  currentGame: string | null;
  gameHistory: DivinationRecord[];
  setCurrentGame: (gameId: string | null) => void;
  addToHistory: (record: DivinationRecord) => void;
  clearHistory: () => void;
}

/**
 * 完整的应用状态类型
 */
type AppStore = SettingsSlice & UISlice & MasterSlice & GameSlice;

/**
 * 默认设置
 */
const defaultSettings: Settings = DEFAULT_SETTINGS;

/** 默认顾问。id 仅为旧版本档案兼容键，展示身份为 Yiming 原创角色。 */
const defaultMaster: Master = {
  id: "zhouwenwang",
  name: "河洛先生",
  description: "重视卦理结构与证据边界，以平和方式梳理问题中的变化与选择",
  prompt: "你是河洛先生，一位严谨的传统术数顾问。请区分确定的排盘结果、传统解释与现实建议，不夸大吉凶，不声称能够确定预测未来。"
};

/**
 * 全局应用状态管理
 */
export const APP_STORE_KEY = 'yiming-app-store'
const LEGACY_APP_STORE_KEY = 'zhouwenwang-app-store'
try {
  if (typeof localStorage !== 'undefined') {
    const legacy = localStorage.getItem(LEGACY_APP_STORE_KEY)
    if (legacy && !localStorage.getItem(APP_STORE_KEY)) {
      localStorage.setItem(APP_STORE_KEY, legacy)
    }
    if (legacy) {
      localStorage.removeItem(LEGACY_APP_STORE_KEY)
    }
  }
} catch {
  // ignore storage migration failures
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // 设置状态
      settings: defaultSettings,
      setApiKey: (apiKey: string) =>
        set((state) => ({
          settings: { ...state.settings, apiKey }
        })),
      setSidebarCollapsed: (collapsed: boolean) =>
        set((state) => ({
          settings: { ...state.settings, sidebarCollapsed: collapsed }
        })),
      toggleSidebar: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            sidebarCollapsed: !state.settings.sidebarCollapsed
          }
        })),
      resetSettings: () =>
        set({ settings: defaultSettings }),
      updateSettings: async (newSettings: Partial<Settings>): Promise<StorageResult<void>> => {
        try {
          // 使用 get() 获取当前状态，避免潜在的状态不一致
          const currentSettings = get().settings;
          const updatedSettings = { ...currentSettings, ...newSettings };
          
          // 保存到localStorage
          const result = saveSettings(updatedSettings);
          
          if (result.success) {
            // 更新store状态
            set({ settings: updatedSettings });
          }
          
          return result;
        } catch (error) {
          console.error('更新设置失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '更新设置失败'
          };
        }
      },

      // UI状态
      loading: false,
      error: null,
      setLoading: (loading: boolean) => set({ loading }),
      setError: (error: string | null) => set({ error }),
      clearError: () => set({ error: null }),

      // 大师状态
      selectedMaster: defaultMaster,
      availableMasters: [],
      setSelectedMaster: (master: Master | null) => {
        console.log('设置选中大师:', master);
        set({ selectedMaster: master });
      },
      setAvailableMasters: (masters: Master[]) => set({ availableMasters: masters }),
      initializeDefaultMaster: () => {
        const state = get();
        // 当前选择失效时回到稳定的兼容默认项。
        if (!state.selectedMaster || 
            (state.availableMasters.length > 0 && 
             !state.availableMasters.find(m => m.id === state.selectedMaster?.id))) {
          const fallbackMaster = state.availableMasters.find(m => m.id === defaultMaster.id) || defaultMaster;
          set({ selectedMaster: fallbackMaster });
        }
      },

      // 游戏状态
      currentGame: null,
      gameHistory: [],
      setCurrentGame: (gameId: string | null) => set({ currentGame: gameId }),
      addToHistory: (record: DivinationRecord) =>
        set((state) => ({
          gameHistory: [record, ...state.gameHistory].slice(0, 100) // 保留最近100条记录
        })),
      clearHistory: () => set({ gameHistory: [] }),
    }),
    {
      name: APP_STORE_KEY,
      storage: createJSONStorage(() => localStorage),
      // 只持久化需要的状态
      partialize: (state) => ({
        settings: state.settings,
        selectedMaster: state.selectedMaster,
        gameHistory: state.gameHistory,
      }),
      // 避免在服务器端渲染时出现水合错误
      skipHydration: false,
      // 添加重新水合回调
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log('Store 重新水合完成');
          // 确保有默认大师
          if (!state.selectedMaster) {
            state.selectedMaster = defaultMaster;
          }
        }
      },
    }
  )
);

/**
 * 获取设置的便捷钩子
 */
export const useSettings = () => {
  const settings = useAppStore((state) => state.settings);
  const setApiKey = useAppStore((state) => state.setApiKey);
  const setSidebarCollapsed = useAppStore((state) => state.setSidebarCollapsed);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const resetSettings = useAppStore((state) => state.resetSettings);
  
  return {
    settings,
    setApiKey,
    setSidebarCollapsed,
    toggleSidebar,
    resetSettings,
  };
};

/**
 * 获取UI状态的便捷钩子
 */
export const useUI = () => {
  const loading = useAppStore((state) => state.loading);
  const error = useAppStore((state) => state.error);
  const setLoading = useAppStore((state) => state.setLoading);
  const setError = useAppStore((state) => state.setError);
  const clearError = useAppStore((state) => state.clearError);
  
  return {
    loading,
    error,
    setLoading,
    setError,
    clearError,
  };
};

/**
 * 获取大师状态的便捷钩子
 */
export const useMaster = () => {
  const selectedMaster = useAppStore((state) => state.selectedMaster);
  const availableMasters = useAppStore((state) => state.availableMasters);
  const setSelectedMaster = useAppStore((state) => state.setSelectedMaster);
  const setAvailableMasters = useAppStore((state) => state.setAvailableMasters);
  const initializeDefaultMaster = useAppStore((state) => state.initializeDefaultMaster);
  
  return {
    selectedMaster,
    availableMasters,
    setSelectedMaster,
    setAvailableMasters,
    initializeDefaultMaster,
  };
};

/**
 * 获取游戏状态的便捷钩子
 */
export const useGame = () => {
  const currentGame = useAppStore((state) => state.currentGame);
  const gameHistory = useAppStore((state) => state.gameHistory);
  const setCurrentGame = useAppStore((state) => state.setCurrentGame);
  const addToHistory = useAppStore((state) => state.addToHistory);
  const clearHistory = useAppStore((state) => state.clearHistory);
  
  return {
    currentGame,
    gameHistory,
    setCurrentGame,
    addToHistory,
    clearHistory,
  };
};

/**
 * 主store钩子（用于SettingsModal组件）
 */
export const useStore = () => {
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setApiKey = useAppStore((state) => state.setApiKey);
  const setSidebarCollapsed = useAppStore((state) => state.setSidebarCollapsed);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const resetSettings = useAppStore((state) => state.resetSettings);
  
  return {
    settings,
    updateSettings,
    setApiKey,
    setSidebarCollapsed,
    toggleSidebar,
    resetSettings,
  };
}; 
