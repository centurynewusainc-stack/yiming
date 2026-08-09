// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { ProductSectionTabs } from './ProductSectionTabs'

afterEach(cleanup)

describe('ProductSectionTabs', () => {
  it('把三种时间尺度收进流年分析模块', () => {
    render(
      <MemoryRouter initialEntries={['/forecast/today']}>
        <ProductSectionTabs kind="forecast" />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /年度流年/ })).toHaveAttribute('href', '/forecast')
    expect(screen.getByRole('link', { name: /今日运势/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /人生时间线/ })).toHaveAttribute('href', '/forecast/timeline')
  })

  it('把对话与长期复盘收进命运咨询模块', () => {
    render(
      <MemoryRouter initialEntries={['/advisor/conversations/workspaces']}>
        <ProductSectionTabs kind="advisor" />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /命运咨询/ })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: /议题与复盘/ })).toHaveAttribute('aria-current', 'page')
  })
})
