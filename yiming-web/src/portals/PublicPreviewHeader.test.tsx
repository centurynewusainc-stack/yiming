// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PublicPreviewHeader } from './PublicPreviewHeader'

describe('PublicPreviewHeader', () => {
  it('uses the exact six-route preview navigation without account controls', () => {
    render(
      <MemoryRouter initialEntries={['/destiny']}>
        <PublicPreviewHeader />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: '首页' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '命盘解读' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '流年分析' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '职业顾问' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '情感咨询' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '命运咨询' })).toBeInTheDocument()
    expect(screen.queryByText('咨询档案')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('打开设置')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '查看源码' })).toHaveAttribute('target', '_blank')
  })
})
