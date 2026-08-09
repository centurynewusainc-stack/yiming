import { useEffect, useState } from 'react'
import { CalendarClock, Check, Clipboard, ExternalLink, Link2, RefreshCw, Trash2 } from 'lucide-react'
import {
  listShareSnapshots,
  revokeShareSnapshot,
  updateShareSnapshotExpiry,
  type ShareSnapshotRecord,
} from '../consultation/shareApi'
import '../styles/releaseClosure.css'

const formatDate = (value: number | null) =>
  value ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(value) : '长期有效'

export const ShareArchiveSection = () => {
  const [items, setItems] = useState<ShareSnapshotRecord[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void listShareSnapshots()
      .then((rows) => {
        if (!cancelled) {
          setItems(rows)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const copyShareLink = async (id: string) => {
    await navigator.clipboard.writeText(`${window.location.origin}/share/${id}`)
    setMessage('分享链接已复制。')
  }

  const extend = async (id: string, days: 7 | 30) => {
    setBusyId(id)
    setMessage('')
    try {
      const updated = await updateShareSnapshotExpiry(id, days)
      setItems((current) => current.map((item) => item.id === id ? updated : item))
      setMessage(`分享有效期已从现在起延长为 ${days} 天。`)
    } catch {
      setMessage('有效期更新失败，请确认登录状态后重试。')
    } finally {
      setBusyId(null)
    }
  }

  const revoke = async (id: string) => {
    setBusyId(id)
    setMessage('')
    try {
      await revokeShareSnapshot(id)
      setItems((current) => current.filter((item) => item.id !== id))
      setConfirmRevokeId(null)
      setMessage('分享已撤销，原链接不再可访问。')
    } catch {
      setMessage('分享撤销失败，请稍后再试。')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="release-share-archive" aria-labelledby="share-archive-heading">
      <header>
        <div>
          <span className="release-share-archive__icon"><Link2 aria-hidden="true" /></span>
          <div>
            <h2 id="share-archive-heading">我的分享</h2>
            <p>查看仍可访问的咨询摘要，调整有效期，或立即撤销公开链接。</p>
          </div>
        </div>
        <span className="release-share-archive__count">{items.length} 份</span>
      </header>

      {status === 'loading' ? (
        <div className="release-share-state"><RefreshCw className="release-spin" />正在读取分享档案…</div>
      ) : status === 'error' ? (
        <div className="release-share-state release-share-state--error">分享档案暂时无法读取。登录状态可能已失效，请刷新后重试。</div>
      ) : items.length === 0 ? (
        <div className="release-share-state"><Link2 />你还没有对外分享过咨询摘要。打开任一咨询报告即可生成有期限的脱敏链接。</div>
      ) : (
        <div className="release-share-list">
          {items.map((item) => {
            const expired = Boolean(item.expiresAt && item.expiresAt <= Date.now())
            const busy = busyId === item.id
            return (
              <article key={item.id} className="release-share-row">
                <div className="release-share-row__content">
                  <span>{item.methodLabel}</span>
                  <h3>{item.title}</h3>
                  <p><CalendarClock size={15} />{expired ? '已过期' : `有效至 ${formatDate(item.expiresAt)}`}</p>
                </div>
                <div className="release-share-row__actions">
                  <a href={`/share/${item.id}`} target="_blank" rel="noreferrer" aria-label={`打开分享：${item.title}`}><ExternalLink /></a>
                  <button type="button" onClick={() => void copyShareLink(item.id)} disabled={busy} aria-label={`复制分享：${item.title}`}><Clipboard /></button>
                  <button type="button" onClick={() => void extend(item.id, 7)} disabled={busy}>续 7 天</button>
                  <button type="button" onClick={() => void extend(item.id, 30)} disabled={busy}>续 30 天</button>
                  {confirmRevokeId === item.id ? (
                    <button type="button" className="is-danger" onClick={() => void revoke(item.id)} disabled={busy}><Check />确认撤销</button>
                  ) : (
                    <button type="button" className="is-danger" onClick={() => setConfirmRevokeId(item.id)} disabled={busy}><Trash2 />撤销</button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      {message ? <p className="release-share-archive__message" aria-live="polite">{message}</p> : null}
    </section>
  )
}
