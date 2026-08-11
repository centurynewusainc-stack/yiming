// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest'
import { StorageKeys } from './types'
import {
  DEFAULT_SETTINGS,
  exportSettings,
  importSettings,
  loadSettings,
  saveSettings,
  toggleSidebarCollapsed,
  updateApiKey,
  validateApiKey,
  validateSettings,
} from './settings'

describe('设置兼容契约', () => {
  beforeEach(() => localStorage.clear())

  it('验证、保存并以默认字段补全旧设置', () => {
    expect(validateSettings({ apiKey: '', sidebarCollapsed: false, provider: 'ark', baseURL: '', model: '' })).toBe(true)
    expect(validateSettings({ apiKey: '', sidebarCollapsed: 'false' })).toBe(false)
    localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify({ apiKey: 'legacy-key-123', sidebarCollapsed: true }))
    const loaded = loadSettings()
    expect(loaded.success).toBe(true)
    expect(loaded.data).toMatchObject({ apiKey: 'legacy-key-123', sidebarCollapsed: true, provider: DEFAULT_SETTINGS.provider })
  })

  it('保持密钥、侧栏和导入导出行为', () => {
    expect(validateApiKey('valid_key-123')).toBe(true)
    expect(validateApiKey('bad key')).toBe(false)
    expect(saveSettings(DEFAULT_SETTINGS).success).toBe(true)
    expect(updateApiKey('  valid_key-123  ').data?.apiKey).toBe('valid_key-123')
    expect(toggleSidebarCollapsed().data?.sidebarCollapsed).toBe(true)
    const exported = exportSettings()
    expect(exported.success).toBe(true)
    localStorage.clear()
    const imported = importSettings(exported.data ?? '')
    expect(imported.success).toBe(true)
    expect(imported.data?.apiKey).toBe('valid_key-123')
  })
})
