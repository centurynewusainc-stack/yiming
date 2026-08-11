// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import PublicPreviewUnavailablePage from './PublicPreviewUnavailablePage'

describe('PublicPreviewUnavailablePage', () => {
  it('offers only safe exits from a closed preview route', () => {
    render(
      <MemoryRouter>
        <PublicPreviewUnavailablePage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: '返回案例首页' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: '查看本地部署说明' })).toHaveAttribute(
      'href',
      expect.stringContaining('github.com/centurynewusainc-stack/yiming'),
    )
  })
})
