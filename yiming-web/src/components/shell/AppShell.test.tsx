// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppShell from './AppShell'
import { getGameNavItems, isShellNavActive, primaryNavItems } from './navConfig'
import { SHELL_QUERIES } from './useMediaQuery'

const mockMatchMediaWithWidth = (width: number) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const matches =
      query === SHELL_QUERIES.mobile
        ? width < 768
        : query === SHELL_QUERIES.pad
          ? width >= 768 && width < 1280
          : query === SHELL_QUERIES.pc
            ? width >= 1280
            : false

    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as MediaQueryList
  })
}

const renderShell = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <AppShell>
        <div>页面内容</div>
      </AppShell>
    </MemoryRouter>,
  )

describe('AppShell 三态壳', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('mobile <768：底部四 Tab + 宋体字标 + ☰ 抽屉含术数工具', () => {
    mockMatchMediaWithWidth(375)
    renderShell()

    // 底部主导航
    const bottomNav = screen.getByRole('navigation', { name: '主导航' })
    expect(bottomNav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '问一件事' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '首页' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '记录' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '我的' })).toBeInTheDocument()

    // ☰ 抽屉：全量导航含术法工具
    fireEvent.click(screen.getByRole('button', { name: '打开全部导航' }))
    expect(screen.getByRole('navigation', { name: '全部导航' })).toBeInTheDocument()
    expect(screen.getByText('术数工具')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '六爻占卜' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /设置/ })).toBeInTheDocument()

    // Esc 关闭抽屉
    fireEvent.keyDown(window, { key: 'Escape' })
  })

  it('pad 768–1279：72px Rail + ☰ 抽屉', () => {
    mockMatchMediaWithWidth(1024)
    renderShell()

    const rail = screen.getByRole('navigation', { name: '主导航' })
    expect(rail).toBeInTheDocument()
    // Rail 图标项带 label 提示
    expect(screen.getByRole('link', { name: '咨询档案' })).toBeInTheDocument()
    // 术法图标直接在 Rail 上
    expect(screen.getByRole('link', { name: '奇门遁甲' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '打开全部导航' }))
    expect(screen.getByRole('navigation', { name: '全部导航' })).toBeInTheDocument()
  })

  it('pc ≥1280：交给页面内容渲染页内功能导航', () => {
    mockMatchMediaWithWidth(1440)
    renderShell()

    expect(screen.getByText('页面内容')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
  })
})

describe('navConfig', () => {
  it('主路径导航顺序与底部 Tab 同源', () => {
    expect(primaryNavItems.map((item) => item.to)).toEqual([
      '/',
      '/destiny',
      '/forecast',
      '/advisor/career',
      '/advisor/relationship',
      '/advisor/conversations',
      '/records',
      '/consultation/new',
      '/profile',
    ])
  })

  it('术法工具导航来自游戏注册表且过滤隐藏项', () => {
    const items = getGameNavItems()
    expect(items.length).toBeGreaterThanOrEqual(5)
    expect(items.map((item) => item.to)).not.toContain('/qinshi')
    expect(items.map((item) => item.to)).not.toContain('/lifekline')
    expect(items.map((item) => item.to)).not.toContain('/ziwei')
    expect(items.map((item) => item.to)).not.toContain('/astrology')
    expect(items.map((item) => item.to)).not.toContain('/human-design')
    expect(items.map((item) => item.to)).toContain('/liuyao')
  })

  it('isShellNavActive 与原 Sidebar 判定同源', () => {
    expect(isShellNavActive('/', '/')).toBe(true)
    expect(isShellNavActive('/records', '/')).toBe(false)
    expect(isShellNavActive('/records/abc', '/records')).toBe(true)
    expect(isShellNavActive('/consultation/new', '/consultation/new')).toBe(true)
    expect(isShellNavActive('/consultation/abc/report', '/consultation/new')).toBe(true)
    expect(isShellNavActive('/consultation/abc/report', '/advisor/conversations')).toBe(false)
    expect(isShellNavActive('/forecast/today', '/forecast')).toBe(true)
    expect(isShellNavActive('/forecast/timeline', '/forecast')).toBe(true)
    expect(isShellNavActive('/advisor/conversations/workspaces', '/advisor/conversations')).toBe(true)
    expect(isShellNavActive('/liuyao', '/liuyao')).toBe(true)
  })
})
