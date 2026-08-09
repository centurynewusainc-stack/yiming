// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import fs from 'node:fs'
import path from 'node:path'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InstallHint from './InstallHint'
import { INSTALL_HINT_DISMISS_KEY, isInstallHintDismissedRecently } from './installHintStorage'

describe('PWA 静态资源', () => {
  it('manifest.webmanifest 合法且与「长河 · 拾级」tokens 同源', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'public', 'manifest.webmanifest'), 'utf8'),
    )

    expect(manifest.name).toBe('易明')
    expect(manifest.display).toBe('standalone')
    expect(manifest.theme_color).toBe('#050507')
    expect(manifest.background_color).toBe('#050507')
    expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    )
    expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === 'maskable')).toBe(true)
    expect(manifest.shortcuts[0].url).toBe('/consultation/new')
  })

  it('index.html 声明 manifest / theme-color / viewport-fit / apple-touch-icon', () => {
    const indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8')

    expect(indexHtml).toContain('rel="manifest"')
    expect(indexHtml).toContain('href="/manifest.webmanifest"')
    expect(indexHtml).toContain('name="theme-color" content="#050507"')
    expect(indexHtml).toContain('viewport-fit=cover')
    expect(indexHtml).toContain('rel="apple-touch-icon"')
  })

  it('sw.js 存在且不缓存 /api；main.tsx 仅生产注册', () => {
    const sw = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8')
    expect(sw).toContain("url.pathname.startsWith('/api/')")
    expect(sw).toContain('yiming-shell-v1')

    const main = fs.readFileSync(path.join(process.cwd(), 'src', 'main.tsx'), 'utf8')
    expect(main).toContain('import.meta.env.PROD')
    expect(main).toContain("serviceWorker.register('/sw.js')")
  })

  it('PWA 图标文件齐全', () => {
    for (const file of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
      expect(fs.existsSync(path.join(process.cwd(), 'public', file))).toBe(true)
    }
  })
})

describe('InstallHint 安装引导卡', () => {
  const stubBrowserEnv = ({ ios, standalone }: { ios: boolean; standalone: boolean }) => {
    Object.defineProperty(window.navigator, 'userAgent', {
      value: ios ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1' : 'Mozilla/5.0 (Linux; Android 14) Chrome/120.0',
      configurable: true,
    })
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(display-mode: standalone)' ? standalone : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia
  }

  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('iOS 未安装时展示手动指引，「知道了」关闭并 7 天抑制', () => {
    stubBrowserEnv({ ios: true, standalone: false })
    render(<InstallHint />)

    expect(screen.getByText('把易明放到桌面')).toBeInTheDocument()
    expect(screen.getByText(/添加到主屏幕/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '知道了' }))
    expect(screen.queryByText('把易明放到桌面')).not.toBeInTheDocument()
    expect(isInstallHintDismissedRecently()).toBe(true)
    expect(localStorage.getItem(INSTALL_HINT_DISMISS_KEY)).toBeTruthy()
  })

  it('7 天内已暂不：不再展示', () => {
    localStorage.setItem(INSTALL_HINT_DISMISS_KEY, String(Date.now()))
    stubBrowserEnv({ ios: true, standalone: false })
    render(<InstallHint />)

    expect(screen.queryByText('把易明放到桌面')).not.toBeInTheDocument()
  })

  it('已是独立窗口（已安装）：不再展示', () => {
    stubBrowserEnv({ ios: true, standalone: true })
    render(<InstallHint />)

    expect(screen.queryByText('把易明放到桌面')).not.toBeInTheDocument()
  })
})
