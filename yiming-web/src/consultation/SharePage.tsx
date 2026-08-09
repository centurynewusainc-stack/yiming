import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowRight, Check, Copy, Lock, ShieldOff, Sparkles } from 'lucide-react'
import { CategoryActionHint } from './CategoryActionHint'
import { MethodReadingBoundary } from './MethodReadingBoundary'
import { preferredStyleLabel } from './preferredStyle'
import { hasSubstantialChartText, readSubstantialChartString } from '../games/shared/chartString'
import { asConsultationMethod, categoryFromLabel } from './reportTemplate'
import { buildShareSummary, type ShareSnapshotPayload } from './share'
import { preferProgramSignals, sanitizeBasisSignals, sanitizeDisplayProse } from './programSignals'
import { sanitizeConsultationSummary } from './recordSummary'
import { reconcileStaleBaziConsultationThread } from './service'
import { createPublicShareSnapshot, revokeShareSnapshot } from './shareApi'
import { getConsultationThread } from './storage'
import { nightVoyageGradient, serifFontFamily } from '../styles/designTokens'
import type { ConsultationMethod, ConsultationThread } from './types'

export interface SharePageSummary extends ShareSnapshotPayload {
  originalQuestionPreview: string
}

const resolveShareMethod = (summary: SharePageSummary): ConsultationMethod | null => {
  return (
    asConsultationMethod(summary.method) ??
    asConsultationMethod(summary.methodLabel) ??
    null
  )
}

const resolveShareCategoryLabel = (summary: SharePageSummary): string | null => {
  const label = readSubstantialChartString(summary.categoryLabel)
  if (label) return label
  const fromTitle = summary.title.match(/^一份(.+)咨询摘要$/)
  const titleLabel = fromTitle?.[1]
  return titleLabel && hasSubstantialChartText(titleLabel) ? titleLabel : null
}

const resolveShareStyleLabel = (summary: SharePageSummary): string => {
  const label = readSubstantialChartString(summary.preferredStyleLabel)
  if (label) return label
  return preferredStyleLabel(summary.preferredStyle)
}

export const ShareSummaryView = ({ summary, management }: { summary: SharePageSummary; management?: ReactNode }) => {
  const method = resolveShareMethod(summary)
  const topicLabel = resolveShareCategoryLabel(summary)
  const topicCategory = categoryFromLabel(topicLabel)
  const styleLabel = resolveShareStyleLabel(summary)
  const basisSignals = preferProgramSignals(sanitizeBasisSignals(summary.basisSignals ?? [], 5))
  const title = sanitizeDisplayProse(summary.title) || '一份咨询摘要'
  const posterHook = sanitizeDisplayProse(summary.posterHook) || '先稳住节奏，再看真实反馈'
  const conclusionRaw = sanitizeConsultationSummary(summary.conclusion)
  const conclusion = conclusionRaw || '当前摘要以程序盘面线索为主，完整结论解锁后查看。'
  const translation = sanitizeConsultationSummary(summary.translation) || '这份摘要已做脱敏处理。'
  const action = sanitizeConsultationSummary(summary.action) || '先从一个最小动作开始。'
  const timeline = sanitizeConsultationSummary(summary.timeline) || '先观察近期变化。'
  const actionHintLabel = '议题行动：'
  const rawActionHint =
    typeof summary.categoryActionHint === 'string' ? summary.categoryActionHint.trim() : ''
  const actionHintPayload = rawActionHint.includes(actionHintLabel)
    ? rawActionHint.slice(rawActionHint.indexOf(actionHintLabel) + actionHintLabel.length).trim()
    : rawActionHint
  const validCategoryActionHint =
    rawActionHint && hasSubstantialChartText(actionHintPayload) ? rawActionHint : null

  return (
  <main className="min-h-screen bg-void-950 px-4 py-8 text-white md:py-14">
    <div className="mx-auto max-w-3xl">
      <section
        className="relative overflow-hidden rounded-[2.25rem] border border-lan-700/50 p-6 shadow-2xl shadow-lan-900/40 md:p-10"
        style={{ background: nightVoyageGradient }}
      >
        <div className="relative">
          <div className="mb-8 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-lan-500/50 bg-lan-900/40 px-4 py-2 text-xs font-black tracking-[0.24em] text-lan-100">
              <Sparkles size={14} />
              可分享摘要
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#999999]">
              <Lock size={14} />
              已隐藏隐私问题
            </span>
          </div>

          <p className="text-sm font-bold text-lan-300">{summary.originalQuestionPreview}</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight md:text-6xl" style={{ fontFamily: serifFontFamily }}>{title}</h1>
          <p className="mt-3 text-lg font-bold text-xi-400 md:text-2xl">{posterHook}</p>
          {method ? (
            <MethodReadingBoundary
              method={method}
              className="mt-5 rounded-2xl border border-[#FF9900]/30 bg-black/45 p-5 text-sm leading-7 text-[#CCCCCC]"
            />
          ) : null}
          {topicCategory ? (
            <CategoryActionHint category={topicCategory} className="mt-4 text-sm leading-7 text-[#AAAAAA]" />
          ) : validCategoryActionHint ? (
            <p className="mt-4 text-sm leading-7 text-[#AAAAAA]">{validCategoryActionHint}</p>
          ) : null}
          <p className="mt-5 rounded-2xl border border-[#333333] bg-black/45 p-5 text-lg leading-8 text-[#F2F2F2]">
            {conclusion}
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#151515] p-4">
              <p className="text-xs font-bold text-[#888888]">采用方法</p>
              <p className="mt-2 font-black text-[#FF9900]">{summary.methodLabel}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {topicLabel ? (
                  <p className="inline-flex rounded-full border border-[#FF9900]/35 px-2 py-0.5 text-xs text-[#FFD699]">
                    {topicLabel}
                  </p>
                ) : null}
                <p className="inline-flex rounded-full border border-[#555555] px-2 py-0.5 text-xs text-[#CCCCCC]">
                  {styleLabel}
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#151515] p-4 sm:col-span-2">
              <p className="text-xs font-bold text-[#888888]">程序盘面摘要</p>
              <p className="mt-2 font-semibold text-[#DDDDDD]">{basisSignals.join(' / ')}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#333333] bg-[#111111] p-5">
              <p className="text-sm font-bold text-[#FF9900]">白话解释</p>
              <p className="mt-3 leading-7 text-[#DDDDDD]">{translation}</p>
            </div>
            <div className="rounded-2xl border border-[#333333] bg-[#111111] p-5">
              <p className="text-sm font-bold text-[#FF9900]">建议先做</p>
              <p className="mt-3 leading-7 text-[#DDDDDD]">{action}</p>
            </div>
            <div className="rounded-2xl border border-[#333333] bg-[#111111] p-5 sm:col-span-2">
              <p className="text-sm font-bold text-[#FF9900]">短期窗口</p>
              <p className="mt-3 leading-7 text-[#DDDDDD]">{timeline}</p>
            </div>
          </div>

          <Link
            to="/consultation/new"
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF9900] px-6 py-4 text-lg font-black text-black transition hover:bg-[#E68A00] sm:w-auto"
          >
            我也想问一件事
            <ArrowRight size={20} />
          </Link>
          {management}
        </div>
      </section>
    </div>
  </main>
  )
}

const SharePage = () => {
  const { threadId } = useParams<{ threadId: string }>()
  const location = useLocation()
  const [thread, setThread] = useState<ConsultationThread | null>(() =>
    threadId ? getConsultationThread(threadId) : null,
  )
  const [expiresInDays, setExpiresInDays] = useState<1 | 7 | 30>(7)
  const [published, setPublished] = useState<{ id: string; url: string; expiresAt: number } | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)

  useEffect(() => {
    if (!threadId) {
      setThread(null)
      return
    }

    let cancelled = false
    void reconcileStaleBaziConsultationThread(threadId).then((next) => {
      if (!cancelled) {
        setThread(next ?? getConsultationThread(threadId))
      }
    })

    return () => {
      cancelled = true
    }
  }, [threadId, location.key])

  if (!thread) {
    return (
      <main className="min-h-screen bg-black px-4 py-10 text-white">
        <section className="mx-auto max-w-xl rounded-[2rem] border border-[#333333] bg-[#0D0D0D] p-8 text-center">
          <h1 className="text-3xl font-black">这份摘要不可查看</h1>
          <p className="mt-4 leading-7 text-[#CCCCCC]">本机没有保存这条咨询记录。你可以重新发起一次咨询。</p>
          <Link to="/consultation/new" className="mt-6 inline-flex rounded-2xl bg-[#FF9900] px-6 py-4 font-black text-black">
            开始咨询
          </Link>
        </section>
      </main>
    )
  }

  const summary = buildShareSummary(thread)

  const publish = async () => {
    if (isPublishing || published) return
    setIsPublishing(true)
    setShareError(null)
    try {
      const result = await createPublicShareSnapshot(thread, expiresInDays)
      setPublished({
        id: result.id,
        url: `${window.location.origin}${result.sharePath}`,
        expiresAt: result.expiresAt,
      })
    } catch (error) {
      setShareError(error instanceof Error ? error.message : '分享链接生成失败')
    } finally {
      setIsPublishing(false)
    }
  }

  const copyLink = async () => {
    if (!published) return
    await navigator.clipboard.writeText(published.url)
    setIsCopied(true)
    window.setTimeout(() => setIsCopied(false), 1800)
  }

  const revoke = async () => {
    if (!published) return
    try {
      await revokeShareSnapshot(published.id)
      setPublished(null)
      setIsCopied(false)
      setShareError(null)
    } catch (error) {
      setShareError(error instanceof Error ? error.message : '撤销分享失败')
    }
  }

  return (
    <ShareSummaryView
      summary={summary}
      management={(
        <section className="mt-8 rounded-2xl border border-[#333333] bg-black/55 p-5">
          <div className="flex items-start gap-3">
            <Lock className="mt-1 shrink-0 text-lan-300" size={18} />
            <div>
              <p className="font-black text-white">隐私确认</p>
              <p className="mt-1 text-sm leading-6 text-[#AAAAAA]">
                当前只是本机预览，尚未公开。公开快照不包含原问题、出生信息、聊天记录或账号身份。
              </p>
            </div>
          </div>

          {!published ? (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex-1 text-sm font-bold text-[#CCCCCC]">
                链接有效期
                <select
                  value={expiresInDays}
                  onChange={(event) => setExpiresInDays(Number(event.target.value) as 1 | 7 | 30)}
                  className="mt-2 w-full rounded-xl border border-[#444444] bg-[#151515] px-4 py-3 text-white"
                >
                  <option value={1}>1 天</option>
                  <option value={7}>7 天</option>
                  <option value={30}>30 天</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => void publish()}
                disabled={isPublishing}
                className="rounded-xl bg-[#FF9900] px-5 py-3 font-black text-black disabled:opacity-60 sm:self-end"
              >
                {isPublishing ? '正在生成…' : '确认生成公开链接'}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="break-all rounded-xl border border-[#333333] bg-[#111111] p-4 text-sm text-[#DDDDDD]">
                {published.url}
              </div>
              <p className="text-xs text-[#999999]">有效至 {new Date(published.expiresAt).toLocaleString('zh-CN')}</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => void copyLink()} className="inline-flex items-center gap-2 rounded-xl bg-[#FF9900] px-4 py-3 font-black text-black">
                  {isCopied ? <Check size={18} /> : <Copy size={18} />}
                  {isCopied ? '已复制' : '复制链接'}
                </button>
                <button type="button" onClick={() => void revoke()} className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 px-4 py-3 font-bold text-red-300">
                  <ShieldOff size={18} />
                  撤销公开链接
                </button>
              </div>
            </div>
          )}
          {shareError ? <p className="mt-3 text-sm text-red-300">{shareError}</p> : null}
        </section>
      )}
    />
  )
}

export default SharePage
