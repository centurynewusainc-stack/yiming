import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import frontendPackage from '../package.json'
import backendPackage from '../backend/package.json'

describe('package metadata', () => {
  it('uses the expected yiming frontend package metadata', () => {
    expect(frontendPackage.name).toBe('yiming-frontend')
    expect(frontendPackage.description).toBe('易明 AI Destiny OS 独立开源前端与术数咨询体验')
  })

  it('uses the expected yiming backend package metadata', () => {
    expect(backendPackage.name).toBe('yiming-backend')
    expect(backendPackage.description).toBe('yiming backend API service')
  })

  it('frontend docs point to yiming instead of zhouwenwang-divination', () => {
    const readme = fs.readFileSync(path.join(process.cwd(), 'README.md'), 'utf8')

    expect(readme).not.toContain('zhouwenwang-divination')
    expect(readme).toContain('`yiming/`')
    expect(readme).toContain('npm run dev')
  })

  it('troubleshooting and backend docs use the expected yiming entry guidance', () => {
    const troubleshooting = fs.readFileSync(path.join(process.cwd(), 'TROUBLESHOOTING.md'), 'utf8')
    const backendReadme = fs.readFileSync(path.join(process.cwd(), 'backend', 'README.md'), 'utf8')

    expect(troubleshooting).toContain('先进入 `yiming/` 项目根目录，再运行前端命令；如需后端，请继续执行 `cd backend`')
    expect(backendReadme).toContain('以下命令默认在 `yiming/backend/` 目录中执行；如果你当前位于 `yiming/` 项目根目录，请先运行 `cd backend`。')
  })

  it('keeps primary client storage keys under yiming namespace', async () => {
    const { STORAGE_KEY } = await import('./core/anonymousUser')
    const { CONSULTATION_THREADS_STORAGE_KEY } = await import('./consultation/storage')
    const { StorageKeys } = await import('./core/types')
    const { APP_STORE_KEY } = await import('./core/store')
    const { MEMORY_TIMELINE_STORAGE_KEY } = await import('./core/memoryTimeline')
    const { CONSULTATION_PREFS_STORAGE_KEY } = await import('./core/consultationPreferences')
    const { ANON_PROFILE_STORAGE_KEY } = await import('./core/anonymousProfile')

    expect(STORAGE_KEY).toBe('yiming-anon-user-id')
    expect(CONSULTATION_THREADS_STORAGE_KEY).toBe('yiming-consultation-threads')
    expect(StorageKeys.SETTINGS).toBe('yiming_settings')
    expect(StorageKeys.DIVINATION_RECORDS).toBe('yiming_records')
    expect(APP_STORE_KEY).toBe('yiming-app-store')
    expect(MEMORY_TIMELINE_STORAGE_KEY).toBe('yiming-memory-timeline')
    expect(CONSULTATION_PREFS_STORAGE_KEY).toBe('yiming-consultation-preferences')
    expect(ANON_PROFILE_STORAGE_KEY).toBe('yiming-anon-birth-profile')
  })

  it('export payload description uses yiming branding', () => {
    const settingsSource = fs.readFileSync(path.join(process.cwd(), 'src/core/settings.ts'), 'utf8')

    expect(settingsSource).toContain("description: '易明咨询记录导出文件'")
    expect(settingsSource).not.toContain('周文王占卜记录导出文件')
    expect(settingsSource).not.toContain('导出占卜记录失败')
  })

  it('document title uses yiming branding', () => {
    const indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8')

    expect(indexHtml).toContain('<title>易明</title>')
    expect(indexHtml).not.toContain('周文王在线算命')
  })

  it('sidebar brand uses yiming not AI占卜', () => {
    const sidebar = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/Sidebar.tsx'), 'utf8')

    expect(sidebar).toContain('AI易明')
    expect(sidebar).not.toContain('AI占卜')
  })

  it('retires MobileDetector: mobile web is a first-class shell', () => {
    const layout = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/Layout.tsx'), 'utf8')
    const commonIndex = fs.readFileSync(path.join(process.cwd(), 'src/components/common/index.ts'), 'utf8')

    expect(layout).not.toContain('MobileDetector')
    expect(commonIndex).not.toContain('MobileDetector')
    expect(fs.existsSync(path.join(process.cwd(), 'src/components/common/MobileDetector.tsx'))).toBe(false)
  })
})
