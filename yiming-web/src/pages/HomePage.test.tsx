// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import HomePage from './HomePage'

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

const renderPreviewHome = () =>
  render(
    <MemoryRouter>
      <HomePage previewEnabled />
    </MemoryRouter>,
  )

describe('HomePage「AI Destiny OS」首页', () => {
  afterEach(() => {
    cleanup()
  })

  it('展示新版品牌定位与咨询入口', () => {
    renderHome()

    expect(screen.getByRole('heading', { name: 'AI Destiny OS' })).toBeInTheDocument()
    expect(screen.getByText('你的AI人生顾问系统')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '开始咨询' })).toBeInTheDocument()
    expect(screen.getByText('念念相续，难觅世间良药；寻命求缘，不外但求心安')).toBeInTheDocument()
  })

  it('展示四个语义明确的核心功能入口', () => {
    renderHome()

    const entries = within(screen.getByRole('region', { name: '核心功能入口' }))
    expect(entries.getByRole('link', { name: /命盘解读/ })).toHaveAttribute('href', '/destiny')
    expect(entries.getByRole('link', { name: /流年分析/ })).toHaveAttribute('href', '/forecast')
    expect(entries.getByRole('link', { name: /职业顾问/ })).toHaveAttribute('href', '/advisor/career')
    expect(entries.getByRole('link', { name: /情感咨询/ })).toHaveAttribute('href', '/advisor/relationship')
  })

  it('展示命盘、人生顾问与老黄历式今日运势', () => {
    renderHome()

    expect(screen.getByRole('region', { name: '你的命盘' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'AI 人生顾问' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '今日运势' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /今日所宜/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /今日所忌/ })).toBeInTheDocument()
    expect(screen.getByText(/经纬度 · 时区/)).toBeInTheDocument()
  })

  it('公开预览展示统一案例并移除个人写入入口', () => {
    renderPreviewHome()

    expect(screen.getByText('阿尔伯特·爱因斯坦')).toBeInTheDocument()
    expect(screen.getByText(/1879-03-14 · 11:30 LMT/)).toBeInTheDocument()
    expect(screen.getByText('历史人物案例')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /查看预生成解读/ })).toHaveAttribute('href', '/advisor/conversations')
    expect(screen.queryByText('完善档案')).not.toBeInTheDocument()
    expect(screen.queryByText('系统设置')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '开始咨询' })).not.toBeInTheDocument()
  })
})
