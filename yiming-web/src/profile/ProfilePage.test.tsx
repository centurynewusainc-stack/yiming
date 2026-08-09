// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getAnonymousBirthProfile } from '../core/anonymousProfile'
import { getConsultationPreferences } from '../core/consultationPreferences'
import { listMemoryEvents } from '../core/memoryTimeline'
import ProfilePage from './ProfilePage'

vi.mock('../core/anonymousProfile', () => ({
  getAnonymousBirthProfile: vi.fn(() => null),
  saveAnonymousBirthProfile: vi.fn(),
}))

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(() => 'anon_test'),
}))

vi.mock('../core/consultationPreferences', () => ({
  getConsultationPreferences: vi.fn(() => ({
    preferredStyle: 'professional',
    focusAreas: [],
    lastCategory: 'family',
    lastMethod: 'liuyao',
  })),
  saveConsultationPreferences: vi.fn(),
}))

vi.mock('../core/memoryTimeline', () => ({
  listMemoryEvents: vi.fn(() => [
    {
      id: 'mem_1',
      threadId: 'thread_1',
      category: 'wealth',
      method: 'qimen',
      title: '收益窗口还开吗',
      createdAt: 1,
      programHint: '值使门生门',
    },
    {
      id: 'mem_2',
      threadId: 'thread_2',
      category: 'relationship',
      method: 'liuyao',
      title: '仅有知识依据',
      createdAt: 2,
      programHint: '知识依据：liuyao.yingqi-window',
    },
  ]),
}))

describe('ProfilePage', () => {
  afterEach(() => {
    cleanup()
    vi.mocked(getAnonymousBirthProfile).mockReturnValue(null)
    vi.mocked(getConsultationPreferences).mockReturnValue({
      preferredStyle: 'professional',
      focusAreas: [],
      lastCategory: 'family',
      lastMethod: 'liuyao',
    })
    vi.mocked(listMemoryEvents).mockReturnValue([
      {
        id: 'mem_1',
        threadId: 'thread_1',
        category: 'wealth',
        method: 'qimen',
        title: '收益窗口还开吗',
        createdAt: 1,
        programHint: '值使门生门',
      },
      {
        id: 'mem_2',
        threadId: 'thread_2',
        category: 'relationship',
        method: 'liuyao',
        title: '仅有知识依据',
        createdAt: 2,
        programHint: '知识依据：liuyao.yingqi-window',
      },
    ])
  })

  it('shows habit category action hint from local preferences', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.getAllByText('家庭事务').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(1)
  })

  it('shows category action hint on each memory timeline event', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.getByText('收益窗口还开吗')).toBeInTheDocument()
    expect(screen.getAllByText(/财富规划/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/程序线索：值使门生门/)).toBeInTheDocument()
    expect(screen.getByText(/知识框架：应期观察窗口/)).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument()
    expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(2)
  })

  it('reloads birth profile and timeline when location.key changes', async () => {
    const router = createMemoryRouter(
      [{ path: '/profile', element: <ProfilePage /> }],
      { initialEntries: ['/profile'] },
    )

    render(<RouterProvider router={router} />)

    expect(screen.getByText('收益窗口还开吗')).toBeInTheDocument()

    vi.mocked(getAnonymousBirthProfile).mockReturnValue({
      gender: 'female',
      birthDate: '1990-05-01',
      birthTime: '08:30',
      birthPlace: '上海',
    })
    vi.mocked(getConsultationPreferences).mockReturnValue({
      preferredStyle: 'gentle',
      focusAreas: [],
      lastCategory: 'career',
      lastMethod: 'bazi',
    })
    vi.mocked(listMemoryEvents).mockReturnValue([
      {
        id: 'mem_new',
        threadId: 'thread_new',
        category: 'career',
        method: 'bazi',
        title: '新的时间线事件',
        createdAt: 9,
        programHint: '日主偏弱',
      },
    ])

    // 同路由仅换 search，组件实例保留；依赖 location.key 触发重读
    await act(async () => {
      await router.navigate('/profile?from=consultation')
    })

    expect(screen.getByDisplayValue('1990-05-01')).toBeInTheDocument()
    expect(screen.getByDisplayValue('08:30')).toBeInTheDocument()
    expect(screen.getByDisplayValue('上海')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '温和安抚', pressed: true })).toBeInTheDocument()
    expect(screen.getByText('新的时间线事件')).toBeInTheDocument()
    expect(screen.queryByText('收益窗口还开吗')).not.toBeInTheDocument()
  })
})
