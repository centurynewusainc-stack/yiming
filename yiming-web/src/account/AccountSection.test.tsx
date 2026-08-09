// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AccountSection from './AccountSection'
import { AuthApiError } from './authApi'

vi.mock('./authApi', () => ({
  AuthApiError: class AuthApiError extends Error {
    status: number
    constructor(message: string, status: number) {
      super(message)
      this.name = 'AuthApiError'
      this.status = status
    }
  },
  registerAccount: vi.fn(),
  loginAccount: vi.fn(),
  logoutAccount: vi.fn(),
  bindAnonymousDataToAccount: vi.fn(),
  exportAccountData: vi.fn(),
  deleteAccount: vi.fn(),
  fetchCurrentAccount: vi.fn(),
}))

vi.mock('./privacyApi', () => ({
  listPrivacyConsents: vi.fn(async () => []),
  updatePrivacyConsent: vi.fn(async (purpose: string, status: string) => ({
    purpose, status, policyVersion: 'privacy-v1', source: 'web', createdAt: 1,
  })),
}))

const mockGetAccountSession = vi.fn()
vi.mock('../core/account', () => ({
  getAccountSession: () => mockGetAccountSession(),
}))

const mockGetAnonymousUserId = vi.fn()
vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: () => mockGetAnonymousUserId(),
}))

const { registerAccount, loginAccount, logoutAccount, bindAnonymousDataToAccount, deleteAccount } = vi.mocked(
  await import('./authApi'),
)
const { updatePrivacyConsent } = vi.mocked(await import('./privacyApi'))

const renderSection = () =>
  render(
    <MemoryRouter>
      <AccountSection />
    </MemoryRouter>,
  )

describe('AccountSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAccountSession.mockReturnValue(null)
    mockGetAnonymousUserId.mockReturnValue('anon_local')
  })

  afterEach(() => {
    cleanup()
  })

  it('registers and binds the local anonymous data, then shows the logged-in view', async () => {
    registerAccount.mockResolvedValue({
      user: { id: 'user_1', email: 'demo@example.com', boundAnonymousOwnerIds: ['anon_local'] },
      migratedConsultations: 2,
      migratedSnapshots: 1,
    })

    renderSection()

    fireEvent.change(screen.getByLabelText('邮箱'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText(/密码/), { target: { value: 'password-123' } })
    fireEvent.click(screen.getByRole('button', { name: '注册并绑定本机数据' }))

    await waitFor(() => expect(registerAccount).toHaveBeenCalledWith('demo@example.com', 'password-123'))
    await screen.findByText('demo@example.com')
    expect(screen.getByText(/咨询记录 2 条、分享快照 1 份/)).toBeInTheDocument()
  })

  it('switches to login mode and surfaces server errors', async () => {
    loginAccount.mockRejectedValue(new AuthApiError('邮箱或密码不正确', 401))

    renderSection()

    fireEvent.click(screen.getByRole('button', { name: '登录已有账号' }))
    fireEvent.change(screen.getByLabelText('邮箱'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText(/密码/), { target: { value: 'wrong-password' } })
    fireEvent.click(screen.getByRole('button', { name: '登录并绑定本机数据' }))

    await waitFor(() => expect(loginAccount).toHaveBeenCalled())
    expect(await screen.findByRole('alert')).toHaveTextContent('邮箱或密码不正确')
    // 仍在未登录视图
    expect(screen.getByLabelText('邮箱')).toBeInTheDocument()
  })

  it('shows the account view when logged in and supports manual bind and logout', async () => {
    mockGetAccountSession.mockReturnValue({
      token: 'token_abc',
      expiresAt: Date.now() + 60_000,
      user: { id: 'user_1', email: 'demo@example.com', boundAnonymousOwnerIds: ['anon_a', 'anon_b'] },
    })
    bindAnonymousDataToAccount.mockResolvedValue({ migratedConsultations: 0, migratedSnapshots: 0 })
    logoutAccount.mockResolvedValue(undefined)

    renderSection()

    expect(screen.getByText('demo@example.com')).toBeInTheDocument()
    expect(screen.getByText(/已绑定 2 个匿名身份的数据/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /绑定本机匿名数据/ }))
    await waitFor(() => expect(bindAnonymousDataToAccount).toHaveBeenCalled())
    expect(await screen.findByText(/已是最新绑定状态/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /退出登录/ }))
    await waitFor(() => expect(logoutAccount).toHaveBeenCalled())
    expect(await screen.findByText(/已退出登录/)).toBeInTheDocument()
    // 回到未登录视图
    expect(await screen.findByLabelText('邮箱')).toBeInTheDocument()
  })

  it('clears the account view when bind reports an expired session', async () => {
    mockGetAccountSession.mockReturnValue({
      token: 'token_abc',
      expiresAt: Date.now() + 60_000,
      user: { id: 'user_1', email: 'demo@example.com' },
    })
    bindAnonymousDataToAccount.mockRejectedValue(new AuthApiError('登录状态已失效，请重新登录', 401))

    renderSection()

    fireEvent.click(screen.getByRole('button', { name: /绑定本机匿名数据/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('登录状态已失效，请重新登录')
    // 401 后回到未登录视图
    await waitFor(() => expect(screen.getByLabelText('邮箱')).toBeInTheDocument())
  })

  it('updates optional consent and requires the exact email before account deletion', async () => {
    mockGetAccountSession.mockReturnValue({
      expiresAt: Date.now() + 60_000,
      user: { id: 'user_1', email: 'demo@example.com' },
    })
    deleteAccount.mockResolvedValue(undefined)

    renderSection()

    fireEvent.click(screen.getByRole('checkbox', { name: /个性化解读/ }))
    await waitFor(() => expect(updatePrivacyConsent).toHaveBeenCalledWith('personalization', 'granted'))

    fireEvent.click(screen.getByText('删除账号与云端数据'))
    const deleteButton = screen.getByRole('button', { name: /永久删除账号/ })
    expect(deleteButton).toBeDisabled()
    fireEvent.change(screen.getByLabelText('输入账号邮箱确认删除'), { target: { value: 'demo@example.com' } })
    expect(deleteButton).toBeEnabled()
    fireEvent.click(deleteButton)
    await waitFor(() => expect(deleteAccount).toHaveBeenCalled())
    expect(await screen.findByText(/账号与云端私有数据已删除/)).toBeInTheDocument()
  })
})
