// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import PublicPreviewMainContent from './PublicPreviewMainContent'

vi.mock('../../pages/HomePage', () => ({ default: () => <div>公开首页</div> }))
vi.mock('../../portals/DestinyOverviewPage', () => ({ default: () => <div>公开命盘</div> }))
vi.mock('../../portals/AnnualForecastPage', () => ({ default: () => <div>公开流年</div> }))
vi.mock('../../portals/CareerAdvisorPage', () => ({ default: () => <div>公开职业</div> }))
vi.mock('../../portals/RelationshipAdvisorPage', () => ({ default: () => <div>公开情感</div> }))
vi.mock('../../portals/AdvisorConversationHubPage', () => ({ default: () => <div>公开咨询</div> }))

describe('PublicPreviewMainContent', () => {
  it('renders an approved route', () => {
    render(
      <MemoryRouter initialEntries={['/destiny']}>
        <PublicPreviewMainContent />
      </MemoryRouter>,
    )

    expect(screen.getByText('公开命盘')).toBeInTheDocument()
  })

  it('replaces a closed route with the preview boundary page', () => {
    render(
      <MemoryRouter initialEntries={['/records']}>
        <PublicPreviewMainContent />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: '此功能未开放在线预览' })).toBeInTheDocument()
    expect(screen.queryByText('咨询档案')).not.toBeInTheDocument()
  })
})
