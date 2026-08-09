// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getAnonymousBirthProfile } from '../core/anonymousProfile'
import ConsultationStartPage from './ConsultationStartPage'
import { createConsultationThread } from './service'

vi.mock('../core/anonymousProfile', () => ({
  getAnonymousBirthProfile: vi.fn(() => null),
  saveAnonymousBirthProfile: vi.fn(),
}))

vi.mock('../core/consultationPreferences', () => ({
  getConsultationPreferences: vi.fn(() => ({
    lastCategory: 'relationship',
    focusAreas: ['行动建议'],
    preferredStyle: 'professional',
    lastMethod: undefined,
  })),
  saveConsultationPreferences: vi.fn(),
}))

vi.mock('./service', () => ({
  createConsultationThread: vi.fn(),
}))

describe('ConsultationStartPage', () => {
  afterEach(() => {
    cleanup()
    vi.mocked(getAnonymousBirthProfile).mockReturnValue(null)
    vi.mocked(createConsultationThread).mockReset()
  })

  it('disables submit for punctuation-only questions even when long enough', () => {
    render(
      <MemoryRouter>
        <ConsultationStartPage />
      </MemoryRouter>,
    )

    const question = screen.getByLabelText(/你的核心问题/) as HTMLTextAreaElement
    fireEvent.change(question, { target: { value: '————————' } })
    const submitButtons = screen.getAllByRole('button', { name: /生成方法推荐/ })
    expect(submitButtons.length).toBeGreaterThan(0)
    for (const button of submitButtons) {
      expect(button).toBeDisabled()
    }
    expect(createConsultationThread).not.toHaveBeenCalled()
  })

  it('shows dream reading tip when dream category is selected', () => {
    render(
      <MemoryRouter>
        <ConsultationStartPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /梦境解析/ }))
    expect(screen.getByText(/象征提醒与可执行动作/)).toBeInTheDocument()
    expect(screen.getByText(/不是预言吉凶/)).toBeInTheDocument()
    expect(screen.getByText(/议题行动/)).toBeInTheDocument()
    expect(screen.getByText(/把梦当提醒，不当预言/)).toBeInTheDocument()
  })

  it('prefills the homepage question and category from URL parameters', () => {
    render(
      <MemoryRouter initialEntries={['/consultation/new?category=career&question=我是否应该接受新的工作机会？']}>
        <ConsultationStartPage />
      </MemoryRouter>,
    )

    expect(screen.getByLabelText(/你的核心问题/)).toHaveValue('我是否应该接受新的工作机会？')
    expect(screen.getByRole('button', { name: /事业发展/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('reloads birth profile fields when location.key changes', async () => {
    const router = createMemoryRouter(
      [{ path: '/consultation/new', element: <ConsultationStartPage /> }],
      { initialEntries: ['/consultation/new'] },
    )

    render(<RouterProvider router={router} />)

    const dateInput = screen.getByLabelText(/出生日期/) as HTMLInputElement
    fireEvent.change(dateInput, { target: { value: '1985-05-05' } })
    expect(dateInput.value).toBe('1985-05-05')

    vi.mocked(getAnonymousBirthProfile).mockReturnValue({
      gender: 'female',
      birthDate: '1990-05-01',
      birthTime: '08:30',
      birthPlace: '上海',
    })

    await act(async () => {
      await router.navigate('/consultation/new?from=profile')
    })

    expect(screen.getByDisplayValue('1990-05-01')).toBeInTheDocument()
    expect(screen.getByDisplayValue('08:30')).toBeInTheDocument()
    expect(screen.getByDisplayValue('上海')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('1985-05-05')).not.toBeInTheDocument()
  })
})
