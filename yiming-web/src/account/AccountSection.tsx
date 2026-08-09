import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Download, KeyRound, Link2, LogOut, ShieldCheck, Trash2 } from 'lucide-react'
import { getAccountSession, type AccountUser } from '../core/account'
import { getAnonymousUserId } from '../core/anonymousUser'
import {
  bindAnonymousDataToAccount,
  loginAccount,
  logoutAccount,
  registerAccount,
  AuthApiError,
  deleteAccount,
  exportAccountData,
} from './authApi'
import {
  listPrivacyConsents,
  updatePrivacyConsent,
  type PrivacyConsent,
  type PrivacyPurpose,
} from './privacyApi'
import '../styles/releaseClosure.css'

const formatBindMessage = (migratedConsultations?: number, migratedSnapshots?: number): string => {
  const consultations = migratedConsultations ?? 0
  const snapshots = migratedSnapshots ?? 0
  if (consultations === 0 && snapshots === 0) {
    return '本机匿名云端数据已是最新绑定状态。'
  }
  return `已绑定本机匿名数据：咨询记录 ${consultations} 条、分享快照 ${snapshots} 份，云端记录已切到账号。`
}

const AccountSection = () => {
  const location = useLocation()
  const [accountUser, setAccountUser] = useState<AccountUser | null>(() => getAccountSession()?.user ?? null)
  const [mode, setMode] = useState<'login' | 'register'>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [consents, setConsents] = useState<PrivacyConsent[]>([])
  const [deleteConfirmation, setDeleteConfirmation] = useState('')

  useEffect(() => {
    // 与其他页签切换返回时重读会话，避免 history 复用实例仍显示旧登录态
    setAccountUser(getAccountSession()?.user ?? null)
  }, [location.key])

  useEffect(() => {
    if (!accountUser) {
      setConsents([])
      return
    }
    let cancelled = false
    void listPrivacyConsents()
      .then((rows) => {
        if (!cancelled) setConsents(rows)
      })
      .catch(() => {
        if (!cancelled) setError('隐私授权记录暂时无法读取，请稍后再试。')
      })
    return () => {
      cancelled = true
    }
  }, [accountUser])

  const resetFeedback = () => {
    setError('')
    setMessage('')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    resetFeedback()

    if (busy) return
    setBusy(true)

    try {
      const result = mode === 'register' ? await registerAccount(email, password) : await loginAccount(email, password)
      setAccountUser(result.user)
      setPassword('')
      setMessage(
        `${mode === 'register' ? '注册' : '登录'}成功。${formatBindMessage(
          result.migratedConsultations,
          result.migratedSnapshots,
        )}`,
      )
    } catch (submitError) {
      if (submitError instanceof AuthApiError) {
        setError(submitError.message)
      } else {
        setError('网络异常，请稍后重试')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleBind = async () => {
    resetFeedback()
    if (busy) return
    setBusy(true)

    try {
      const result = await bindAnonymousDataToAccount()
      if (!result) {
        setMessage('本机还没有匿名云端数据需要绑定。')
      } else {
        setMessage(formatBindMessage(result.migratedConsultations, result.migratedSnapshots))
      }
    } catch (bindError) {
      if (bindError instanceof AuthApiError) {
        setError(bindError.message)
        if (bindError.status === 401) {
          setAccountUser(null)
        }
      } else {
        setError('网络异常，请稍后重试')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = async () => {
    resetFeedback()
    await logoutAccount()
    setAccountUser(null)
    setMessage('已退出登录，云端记录切换回本机匿名模式。')
  }

  const handleExport = async () => {
    resetFeedback()
    setBusy(true)
    try {
      const payload = await exportAccountData()
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `yiming-account-${new Date().toISOString().slice(0, 10)}.json`
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('账号数据已导出为 JSON 文件。')
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : '账号数据导出失败')
    } finally {
      setBusy(false)
    }
  }

  const handleConsent = async (purpose: PrivacyPurpose, granted: boolean) => {
    resetFeedback()
    setBusy(true)
    try {
      const next = await updatePrivacyConsent(purpose, granted ? 'granted' : 'withdrawn')
      setConsents((current) => [next, ...current])
      setMessage(granted ? '这项授权已开启。' : '这项授权已撤回。')
    } catch (consentError) {
      setError(consentError instanceof Error ? consentError.message : '隐私授权更新失败')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!accountUser || deleteConfirmation !== accountUser.email || busy) return
    resetFeedback()
    setBusy(true)
    try {
      await deleteAccount()
      setAccountUser(null)
      setDeleteConfirmation('')
      setMessage('账号与云端私有数据已删除，本机恢复为匿名模式。')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : '账号删除失败')
    } finally {
      setBusy(false)
    }
  }

  const consentEnabled = (purpose: PrivacyPurpose) =>
    consents.find((item) => item.purpose === purpose)?.status === 'granted'

  return (
    <section className="release-account-card">
      <div className="release-account-card__icon">
        <KeyRound size={24} />
      </div>
      <h2 className="mb-2 text-2xl font-bold">账号与云端绑定</h2>

      {accountUser ? (
        <div className="release-account-card__body">
          <p className="release-account-card__identity">
            已登录账号：<strong>{accountUser.email}</strong>
          </p>
          <p className="release-account-card__note">
            云端咨询记录与分享快照按此账号隔离，跨设备登录可见。
            {accountUser.boundAnonymousOwnerIds && accountUser.boundAnonymousOwnerIds.length > 0
              ? ` 已绑定 ${accountUser.boundAnonymousOwnerIds.length} 个匿名身份的数据。`
              : ''}
          </p>
          <div className="release-account-card__actions">
            <button
              type="button"
              onClick={handleBind}
              disabled={busy || !getAnonymousUserId()}
              className="release-button release-button--secondary"
            >
              <Link2 size={16} />
              绑定本机匿名数据
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="release-button release-button--secondary"
            >
              <LogOut size={16} />
              退出登录
            </button>
            <button type="button" onClick={handleExport} disabled={busy} className="release-button release-button--primary">
              <Download size={16} />
              导出我的数据
            </button>
          </div>

          <section className="release-privacy" aria-labelledby="privacy-heading">
            <div className="release-privacy__heading">
              <ShieldCheck aria-hidden="true" />
              <div>
                <h3 id="privacy-heading">隐私与数据使用</h3>
                <p>你可以随时调整非必要用途；基础服务数据可通过删除账号彻底终止。</p>
              </div>
            </div>
            <div className="release-privacy__choices">
              {([
                ['personalization', '个性化解读', '允许新咨询结合你已确认的偏好与历史线索。'],
                ['notifications', '提醒与回顾', '允许发送你主动设置的阶段回顾与时间提醒。'],
                ['analytics', '匿名产品改进', '允许使用去标识化的使用信号改进体验。'],
              ] as const).map(([purpose, label, description]) => (
                <label key={purpose} className="release-consent-row">
                  <span><strong>{label}</strong><small>{description}</small></span>
                  <input
                    type="checkbox"
                    checked={consentEnabled(purpose)}
                    disabled={busy}
                    onChange={(event) => void handleConsent(purpose, event.target.checked)}
                  />
                </label>
              ))}
            </div>
          </section>

          <details className="release-danger-zone">
            <summary>删除账号与云端数据</summary>
            <p>此操作会永久删除账号、出生档案、咨询、分享及其他云端私有数据，无法撤销。</p>
            <label>
              <span>输入账号邮箱确认删除</span>
              <input
                value={deleteConfirmation}
                onChange={(event) => setDeleteConfirmation(event.target.value)}
                autoComplete="off"
              />
            </label>
            <button
              type="button"
              className="release-button release-button--danger"
              disabled={busy || deleteConfirmation !== accountUser.email}
              onClick={() => void handleDelete()}
            >
              <Trash2 size={16} />
              永久删除账号
            </button>
          </details>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <p className="release-account-card__note">
            注册或登录后，本机匿名咨询记录与分享快照会自动绑定到账号，云端记录跨设备可见；不登录时仍是匿名本机模式。
          </p>
          <div className="mb-4 flex gap-3">
            {(['register', 'login'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                onClick={() => {
                  setMode(item)
                  resetFeedback()
                }}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  mode === item
                    ? 'border-[#a84b2a] bg-[#17171B] text-[#f7f0dd]'
                    : 'border-black/10 bg-[#efe7d8] text-[#5B5960] hover:border-[#a84b2a]/25 hover:text-[#17171B]'
                }`}
              >
                {item === 'register' ? '注册新账号' : '登录已有账号'}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">邮箱</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="release-field"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">密码（8-72 位）</span>
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="release-field"
              />
            </label>
          </div>
          <div className="mt-6">
            <button
              type="submit"
              disabled={busy}
              className="release-button release-button--primary"
            >
              {busy ? '提交中…' : mode === 'register' ? '注册并绑定本机数据' : '登录并绑定本机数据'}
            </button>
          </div>
        </form>
      )}

      {error ? (
        <p role="alert" className="release-feedback release-feedback--error">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="release-feedback release-feedback--success">{message}</p>
      ) : null}
    </section>
  )
}

export default AccountSection
