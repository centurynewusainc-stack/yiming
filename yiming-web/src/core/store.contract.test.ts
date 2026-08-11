// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './settings'
import { useAppStore } from './store'

describe('应用状态兼容契约', () => {
  beforeEach(() => {
    localStorage.clear()
    useAppStore.setState({ settings: DEFAULT_SETTINGS, loading: false, error: null, currentGame: null, gameHistory: [] })
  })

  it('更新设置和界面状态', async () => {
    const store = useAppStore.getState()
    expect((await store.updateSettings({ model: 'deepseek-chat' })).success).toBe(true)
    expect(useAppStore.getState().settings.model).toBe('deepseek-chat')
    useAppStore.getState().setError('连接失败')
    expect(useAppStore.getState().error).toBe('连接失败')
    useAppStore.getState().clearError()
    expect(useAppStore.getState().error).toBeNull()
  })

  it('只保留最近一百条游戏记录', () => {
    for (let index = 0; index < 105; index += 1) {
      useAppStore.getState().addToHistory({ id: `${index}`, type: 'liuyao', timestamp: index, data: {}, master: null })
    }
    expect(useAppStore.getState().gameHistory).toHaveLength(100)
    expect(useAppStore.getState().gameHistory[0]?.id).toBe('104')
  })
})
