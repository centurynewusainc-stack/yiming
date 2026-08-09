import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, MessageCircle, Share2 } from 'lucide-react'
import { CategoryActionHint } from '../consultation/CategoryActionHint'
import { MethodReadingBoundary } from '../consultation/MethodReadingBoundary'
import { preferredStyleLabel, asPreferredStyle } from '../consultation/preferredStyle'
import { asConsultationCategory, asConsultationMethod, categoryLabel, categoryLabelOrNull, displayMethodLabel } from '../consultation/reportTemplate'
import { createPublicShareSnapshot } from '../consultation/shareApi'
import { canChartBaziConsultationIntake, reconcileStaleBaziConsultationThread } from '../consultation/service'
import { getConsultationThread } from '../consultation/storage'
import { serifFontFamily } from '../styles/designTokens'
import type { ConsultationThread } from '../consultation/types'
import { ConsultationRecordShareErrorAlert } from './ConsultationRecordShareErrorAlert'
import { loadConsultationRecordDetail, type ConsultationRecordDetailState } from './recordDetailHelpers'
import type { ConsultationDetailRecord } from './recordApi'
import {
  buildRecordListSummary,
  ensureSummaryCategoryAction,
  ensureSummaryProgramHint,
  resolveRecordDisplayExplanation,
  resolveRecordSummarySignals,
} from '../consultation/recordSummary'
import { displayChartSignalLabel, displayChartSignals, sanitizeDisplayProse } from '../consultation/programSignals'
import { readBaziSkippedReason } from '../games/bazi/chartAnchor'
import { hasSubstantialChartText } from '../games/shared/chartString'

const sanitizeBackendText = (value: unknown): string => sanitizeDisplayProse(value)

const displayBackendProse = (value: unknown, fallback: string): string =>
  sanitizeBackendText(value) || fallback

const displayEvidenceLabel = (raw: unknown): string | null => {
  const sanitized = displayChartSignalLabel(raw)
  if (!sanitized) return null
  return sanitizeBackendText(sanitized) || sanitized
}

const roleLabel = {
  user: '我',
  assistant: 'AI咨询师',
} as const

const SOURCE_MESSAGE_BY_MODE = {
  backend_ready: '当前查看的是云端记录',
  local_backend_error: '云端记录暂时不可用，当前显示的是本机记录',
  local_no_owner: '当前查看的是本机记录',
} as const

type DetailPageViewState =
  | {
      kind: 'backend'
      backendRecord: ConsultationDetailRecord
      sourceMessage: string
      methodLabel: string
      categoryLabel: string | null
      title: string
      summary: string
    }
  | {
      kind: 'local'
      thread: ConsultationThread
      sourceMessage: string
      methodLabel: string
      categoryLabel: string | null
      title: string
      summary: string | undefined
    }
  | {
      kind: 'not_found'
    }
  | {
      kind: 'loading'
    }

const getDetailPageViewState = (recordState: ConsultationRecordDetailState): DetailPageViewState => {
  switch (recordState.mode) {
    case 'loading':
      return { kind: 'loading' }

    case 'backend_ready': {
      const { backendRecord } = recordState

      // 云端详情模式单一叙事：内容只来自后端，不因本机更新/解锁覆盖
      if (!backendRecord) {
        return { kind: 'not_found' }
      }

      return {
        kind: 'backend',
        backendRecord,
        sourceMessage: SOURCE_MESSAGE_BY_MODE.backend_ready,
        methodLabel: displayMethodLabel(backendRecord.method),
        categoryLabel: categoryLabelOrNull(backendRecord.category),
        title: sanitizeDisplayProse(backendRecord.title) || '未命名咨询',
        summary:
          ensureSummaryProgramHint(
            ensureSummaryCategoryAction(backendRecord.summary, backendRecord.category),
            Array.isArray(backendRecord.detail?.evidence?.items)
              ? backendRecord.detail.evidence.items
              : [],
          ) ?? sanitizeDisplayProse(backendRecord.summary),
      }
    }

    case 'local_backend_error':
    case 'local_no_owner': {
      const thread = recordState.localThread

      if (!thread) {
        return { kind: 'not_found' }
      }

      return {
        kind: 'local',
        thread,
        sourceMessage: SOURCE_MESSAGE_BY_MODE[recordState.mode],
        methodLabel: thread.recommendation.label,
        categoryLabel: categoryLabel(thread.intake.category),
        title:
          sanitizeDisplayProse(
            (thread.isUnlocked ? thread.fullReport : thread.freeReport).summary.title,
          ) ||
          sanitizeDisplayProse(thread.intake.question) ||
          '未命名咨询',
        summary: buildRecordListSummary(thread),
      }
    }

    case 'not_found':
      return { kind: 'not_found' }
  }
}

const BackendCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <article className="rounded-2xl border border-[#242424] bg-[#151515] p-5">
    <h3 className="mb-3 text-lg font-bold text-white">{title}</h3>
    {children}
  </article>
)

const BackendResultCardSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  if (!backendRecord.detail.resultCard || !('items' in backendRecord.detail.resultCard) || !Array.isArray(backendRecord.detail.resultCard.items)) {
    return null
  }

  const items = (backendRecord.detail.resultCard.items as Array<{ label?: unknown; value?: unknown }>).filter(
    (item) =>
      hasSubstantialChartText(sanitizeBackendText(item.label)) &&
      hasSubstantialChartText(sanitizeBackendText(item.value)),
  )
  if (items.length === 0) return null

  return (
    <BackendCard title={String(backendRecord.detail.resultCard.title ?? '重点结果')}>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item, index: number) => (
          <div key={index} className="rounded-xl bg-black p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-[#FF9900]">{sanitizeBackendText(item.label)}</p>
            <p className="mt-2 text-sm leading-7 text-[#E6E6E6]">{sanitizeBackendText(item.value)}</p>
          </div>
        ))}
      </div>
    </BackendCard>
  )
}

const BackendWhySection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  if (!backendRecord.detail.whyThisMatters || !('summary' in backendRecord.detail.whyThisMatters)) {
    return null
  }

  const summary = sanitizeBackendText(backendRecord.detail.whyThisMatters.summary)
  const reasons = Array.isArray(backendRecord.detail.whyThisMatters.reasons)
    ? (backendRecord.detail.whyThisMatters.reasons as unknown[])
        .map((item) => sanitizeBackendText(item))
        .filter(Boolean)
    : []
  if (!summary && reasons.length === 0) return null

  return (
    <BackendCard title={String(backendRecord.detail.whyThisMatters.title ?? '为什么这样看')}>
      {summary ? (
        <p className="rounded-2xl bg-black p-4 leading-8 text-[#E6E6E6]">{summary}</p>
      ) : null}
      {reasons.length > 0 ? (
        <ul className="mt-4 space-y-3 text-[#CCCCCC]">
          {reasons.map((item, index) => (
            <li key={index} className="rounded-xl bg-black p-3">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </BackendCard>
  )
}

const BackendTimingSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  if (!('summary' in backendRecord.detail.timing)) {
    return null
  }

  const summary = sanitizeBackendText(backendRecord.detail.timing.summary)
  const reasons = Array.isArray(backendRecord.detail.timing.reasons)
    ? (backendRecord.detail.timing.reasons as unknown[])
        .map((item) => sanitizeBackendText(item))
        .filter(Boolean)
    : []
  const windows = Array.isArray(backendRecord.detail.timing.windows)
    ? (backendRecord.detail.timing.windows as Array<Record<string, unknown>>)
        .map((item) => ({
          label: sanitizeBackendText(item.label),
          text: sanitizeBackendText(item.text),
        }))
        .filter((item) => item.label && item.text)
    : []
  if (!summary && reasons.length === 0 && windows.length === 0) return null

  return (
    <BackendCard title={String(backendRecord.detail.timing.title ?? '时间窗口')}>
      {summary ? (
        <p className="rounded-2xl bg-black p-4 leading-8 text-[#E6E6E6]">{summary}</p>
      ) : null}
      {reasons.length > 0 ? (
        <ul className="mt-4 space-y-3 text-[#CCCCCC]">
          {reasons.map((item, index) => (
            <li key={index} className="rounded-xl bg-black p-3">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      {windows.length > 0 ? (
        <div className="mt-4 space-y-3 text-[#CCCCCC]">
          {windows.map((item, index) => (
            <p key={index}>
              <span className="text-[#FF9900]">{item.label}：</span>
              {item.text}
            </p>
          ))}
        </div>
      ) : null}
    </BackendCard>
  )
}

const BackendWarningsSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  const warnings = backendRecord.detail.warnings
    .map((warning) => sanitizeBackendText(warning))
    .filter(Boolean)
  if (warnings.length === 0) {
    return null
  }

  return (
    <BackendCard title="误判提醒">
      <ul className="space-y-3 text-[#E6E6E6]">
        {warnings.map((warning, index) => (
          <li key={index} className="rounded-xl bg-black p-3">{warning}</li>
        ))}
      </ul>
    </BackendCard>
  )
}

const BackendActionLinksSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  const links = (backendRecord.detail.actionLinks as Array<Record<string, unknown>>)
    .map((item) => {
      const evidence = displayEvidenceLabel(item.evidence)
      if (!evidence) return null
      return {
        evidence,
        plainLanguage: sanitizeBackendText(item.plainLanguage),
        action: sanitizeBackendText(item.action),
      }
    })
    .filter(
      (item): item is { evidence: string; plainLanguage: string; action: string } =>
        Boolean(item?.evidence && item.plainLanguage && item.action),
    )
  if (links.length === 0) {
    return null
  }

  return (
    <BackendCard title="依据对应建议">
      <div className="space-y-4">
        {links.map((item, index) => (
          <div key={index} className="rounded-2xl border border-[#242424] bg-black p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-[#FF9900]">关键依据 {index + 1}</p>
            <p className="mt-2 font-bold text-white">{item.evidence}</p>
            <p className="mt-3 text-sm leading-7 text-[#CCCCCC]">{item.plainLanguage}</p>
            <div className="mt-3 rounded-xl bg-[#151515] p-3 text-sm font-medium text-[#F2F2F2]">
              对应动作：{item.action}
            </div>
          </div>
        ))}
      </div>
    </BackendCard>
  )
}

const BackendEvidenceSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => {
  const explanation = sanitizeBackendText(backendRecord.detail.evidence.explanation)

  return (
    <BackendCard title={String(backendRecord.detail.evidence.title ?? '术数依据')}>
      {explanation ? <p className="leading-8 text-[#E6E6E6]">{explanation}</p> : null}
    </BackendCard>
  )
}

const BackendRecordDetailSection = ({ backendRecord }: { backendRecord: ConsultationDetailRecord }) => (
  <div className="space-y-6">
    <BackendCard title={String(backendRecord.detail.verdict.title ?? '')}>
      <p className="leading-8 text-[#E6E6E6]">
        {displayBackendProse(
          backendRecord.detail.verdict.conclusion,
          '当前摘要以程序盘面线索为主，完整结论解锁后查看。',
        )}
      </p>
    </BackendCard>

    <BackendResultCardSection backendRecord={backendRecord} />

    <BackendEvidenceSection backendRecord={backendRecord} />

    <BackendCard title={String(backendRecord.detail.translation.title ?? '白话解释')}>
      <p className="leading-8 text-[#E6E6E6]">{sanitizeBackendText(backendRecord.detail.translation.text)}</p>
    </BackendCard>

    <BackendWhySection backendRecord={backendRecord} />
    <BackendTimingSection backendRecord={backendRecord} />
    <BackendWarningsSection backendRecord={backendRecord} />
    <BackendActionLinksSection backendRecord={backendRecord} />
  </div>
)

const ConsultationRecordDetailPage = () => {
  const { threadId } = useParams<{ threadId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [recordState, setRecordState] = useState<ConsultationRecordDetailState>(() => ({
    mode: 'loading',
    backendRecord: null,
    localThread: null,
  }))
  const [isSharing, setIsSharing] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    setRecordState({
      mode: 'loading',
      backendRecord: null,
      localThread: null,
    })

    // 补全档案返回时先对账八字跳过态，再加载详情（本机优先逻辑才能读到新盘）
    void reconcileStaleBaziConsultationThread(threadId ?? '')
      .then(() => loadConsultationRecordDetail(threadId))
      .then((nextState) => {
        if (!cancelled) {
          setRecordState(nextState)
        }
      })

    return () => {
      cancelled = true
    }
  }, [threadId, location.key])

  const viewState = getDetailPageViewState(recordState)

  if (viewState.kind === 'loading') {
    return (
      <main className="min-h-screen bg-black py-12 text-white">
        <div className="mx-auto max-w-4xl rounded-[2rem] border border-[#333333] bg-[#101010] p-8 text-center">
          <h1 className="text-3xl font-bold">正在读取咨询档案</h1>
          <p className="mt-4 text-[#CCCCCC]">先确认来源，再展示云端或本机内容。</p>
        </div>
      </main>
    )
  }

  if (viewState.kind === 'not_found') {
    return (
      <main className="min-h-screen bg-black py-12 text-white">
        <div className="mx-auto max-w-4xl rounded-[2rem] border border-[#333333] bg-[#101010] p-8 text-center">
          <h1 className="text-3xl font-bold">没有找到这份咨询档案</h1>
          <p className="mt-4 text-[#CCCCCC]">它可能已被清理，或本机没有保存这条记录。</p>
          <Link to="/records" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF9900] px-5 py-3 font-bold text-black">
            <ArrowLeft size={18} />
            返回咨询档案
          </Link>
        </div>
      </main>
    )
  }

  const actionCategory =
    viewState.kind === 'local'
      ? viewState.thread.intake.category
      : asConsultationCategory(viewState.backendRecord.category)
  const backendMethod =
    viewState.kind === 'backend' ? asConsultationMethod(viewState.backendRecord.method) : null

  const handleShare = async (thread: ConsultationThread) => {
    if (isSharing) {
      return
    }

    setIsSharing(true)

    try {
      const { sharePath } = await createPublicShareSnapshot(thread)
      setShareError(null)
      navigate(sharePath)
    } catch (error) {
      console.error('Failed to create public share snapshot', error)
      setShareError(error instanceof Error ? error.message : '分享链接生成失败，请稍后再试')
      setIsSharing(false)
      return
    }

    setIsSharing(false)
  }

  // 云端详情叙事不混本机正文，但追问/分享仍依赖本机已解锁 thread
  const localCompanion =
    viewState.kind === 'backend' && threadId ? getConsultationThread(threadId) : null
  const showBackendLocalActions = Boolean(localCompanion?.isUnlocked)

  return (
    <main className="min-h-screen bg-[#f6f0e4] py-10 text-[#17171B] md:py-14">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link to="/records" className="inline-flex items-center gap-2 text-sm font-semibold text-[#8a4a2a] hover:text-[#17171B]">
          <ArrowLeft size={16} />
          返回咨询档案
        </Link>

        <section className="rounded-[1.25rem] border border-black/10 bg-[#efe7d8] p-7 md:p-10">
          <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-[0.3em] text-[#8a7142]">
              {viewState.methodLabel}
            </p>
            {viewState.categoryLabel ? (
                <span className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-xs text-[#8a4a2a]">
                {viewState.categoryLabel}
              </span>
            ) : null}
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-5xl" style={{ fontFamily: serifFontFamily }}>
            {viewState.title}
          </h1>
          <p className="mt-5 rounded-xl border border-black/10 bg-[#fffdf8] p-5 leading-8 text-[#17171B]">
            {viewState.summary}
          </p>
          <p className="mt-4 text-sm text-[#5B5960]">{viewState.sourceMessage}</p>
          {(() => {
            const style =
              viewState.kind === 'local'
                ? viewState.thread.intake.preferredStyle
                : asPreferredStyle(viewState.backendRecord.preferredStyle)
            if (!style) return null
            return (
              <p className="mt-3 text-sm text-[#AAAAAA]">
                表达风格：
                <span className="ml-2 rounded-full border border-[#FF9900]/40 px-2 py-0.5 text-[#FF9900]">
                  {preferredStyleLabel(style)}
                </span>
              </p>
            )
          })()}
          {viewState.kind === 'local' &&
          viewState.thread.recommendation.method === 'bazi' &&
          !canChartBaziConsultationIntake(viewState.thread.intake) &&
          readBaziSkippedReason(viewState.thread.divinationData) ? (
            <div
              role="status"
              className="mt-5 rounded-xl border border-[#a84b2a]/25 bg-[#f6ecdf] p-5 text-sm leading-7 text-[#5c4e33]"
            >
                <p className="font-bold text-[#8a4a2a]">八字盘尚未生成</p>
              <p className="mt-2">
                {sanitizeDisplayProse(readBaziSkippedReason(viewState.thread.divinationData)!) ||
                  '出生信息不完整'}
              </p>
              <Link
                to="/profile"
                className="mt-4 inline-flex rounded-lg bg-[#17171B] px-4 py-2 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
              >
                去补全本机档案
              </Link>
            </div>
          ) : null}
          {viewState.kind === 'backend' && backendMethod === 'bazi'
            ? (() => {
                const rawItems = Array.isArray(viewState.backendRecord.detail.evidence.items)
                  ? viewState.backendRecord.detail.evidence.items.filter(
                      (item): item is string => typeof item === 'string',
                    )
                  : []
                const explanation =
                  typeof viewState.backendRecord.detail.evidence.explanation === 'string'
                    ? viewState.backendRecord.detail.evidence.explanation
                    : ''
                const skipped =
                  rawItems.some((item) => item.includes('出生信息')) ||
                  explanation.includes('暂不生成八字盘') ||
                  explanation.includes('出生信息不完整')
                if (!skipped) return null
                const skipMessage =
                  explanation.includes('暂不生成八字盘') || explanation.includes('出生信息不完整')
                    ? sanitizeBackendText(explanation)
                    : '出生信息不完整或格式无效，暂不生成八字盘'
                return (
                  <div
                    role="status"
                    className="mt-5 rounded-2xl border border-[#FF9900]/40 bg-[#FF9900]/10 p-5 text-sm leading-7 text-[#FFD699]"
                  >
                    <p className="font-bold text-[#FF9900]">八字盘尚未生成</p>
                    <p className="mt-2">{skipMessage}</p>
                    <Link
                      to="/profile"
                      className="mt-4 inline-flex rounded-xl bg-[#FF9900] px-4 py-2 font-bold text-black transition hover:bg-[#E68A00]"
                    >
                      去补全本机档案
                    </Link>
                  </div>
                )
              })()
            : null}
          {viewState.kind === 'local' ? (
            <MethodReadingBoundary
              method={viewState.thread.recommendation.method}
              className="mt-5 rounded-2xl border border-[#FF9900]/30 bg-[#0B0B0B] p-5 text-sm leading-7 text-[#CCCCCC]"
            />
          ) : backendMethod ? (
            <MethodReadingBoundary
              method={backendMethod}
              className="mt-5 rounded-2xl border border-[#FF9900]/30 bg-[#0B0B0B] p-5 text-sm leading-7 text-[#CCCCCC]"
            />
          ) : null}
          {actionCategory ? (
            <CategoryActionHint category={actionCategory} className="mt-4 text-sm leading-7 text-[#AAAAAA]" />
          ) : null}
          {viewState.kind === 'local'
            ? (() => {
                const chartSignals = displayChartSignals(resolveRecordSummarySignals(viewState.thread))
                if (chartSignals.length === 0) return null
                const explanation = resolveRecordDisplayExplanation(viewState.thread)
                return (
                  <div className="mt-5 rounded-2xl border border-[#FF9900]/25 bg-black/40 p-5">
                    <p className="text-xs font-bold tracking-[0.24em] text-[#FF9900]">程序盘面摘要</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chartSignals.map((signal) => (
                        <span
                          key={signal}
                          className="rounded-full border border-[#FF9900]/40 px-3 py-1 text-sm text-[#FF9900]"
                        >
                          {signal}
                        </span>
                      ))}
                    </div>
                    {explanation ? (
                      <p className="mt-3 text-sm leading-7 text-[#CCCCCC]">{explanation}</p>
                    ) : null}
                  </div>
                )
              })()
            : null}
          {viewState.kind === 'backend'
            ? (() => {
                const rawItems = Array.isArray(viewState.backendRecord.detail.evidence.items)
                  ? viewState.backendRecord.detail.evidence.items.filter(
                      (item): item is string => typeof item === 'string',
                    )
                  : []
                const items = displayChartSignals(rawItems)
                if (items.length === 0) return null
                const explanation = sanitizeDisplayProse(
                  typeof viewState.backendRecord.detail.evidence.explanation === 'string'
                    ? viewState.backendRecord.detail.evidence.explanation
                    : '',
                )
                return (
                  <div className="mt-5 rounded-2xl border border-[#FF9900]/25 bg-black/40 p-5">
                    <p className="text-xs font-bold tracking-[0.24em] text-[#FF9900]">程序盘面摘要</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {items.map((signal) => (
                        <span
                          key={signal}
                          className="rounded-full border border-[#FF9900]/40 px-3 py-1 text-sm text-[#FF9900]"
                        >
                          {signal}
                        </span>
                      ))}
                    </div>
                    {explanation ? (
                      <p className="mt-3 text-sm leading-7 text-[#CCCCCC]">{explanation}</p>
                    ) : null}
                  </div>
                )
              })()
            : null}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {viewState.kind === 'local' ? (
              <>
                <Link
                  to={`/consultation/${viewState.thread.id}/report`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9900] px-5 py-3 font-bold text-black transition hover:bg-[#E68A00]"
                >
                  <FileText size={18} />
                  查看完整报告
                </Link>
                {viewState.thread.isUnlocked ? (
                  <Link
                    to={`/consultation/${viewState.thread.id}/chat`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF9900] px-5 py-3 font-bold text-[#FF9900] transition hover:bg-[#FF9900] hover:text-black"
                  >
                    <MessageCircle size={18} />
                    继续追问
                  </Link>
                ) : (
                  <Link
                    to={`/consultation/${viewState.thread.id}/report`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF9900] px-5 py-3 font-bold text-[#FF9900] transition hover:bg-[#FF9900] hover:text-black"
                  >
                    <MessageCircle size={18} />
                    查看并解锁报告
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleShare(viewState.thread)}
                  disabled={isSharing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#333333] px-5 py-3 font-bold text-[#CCCCCC] transition hover:border-[#FF9900] hover:text-[#FF9900] disabled:cursor-wait disabled:opacity-70"
                >
                  <Share2 size={18} />
                  {isSharing ? '生成中...' : '生成分享链接'}
                </button>
              </>
            ) : null}
            {viewState.kind === 'backend' && localCompanion && showBackendLocalActions ? (
              <>
                <Link
                  to={`/consultation/${localCompanion.id}/report`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9900] px-5 py-3 font-bold text-black transition hover:bg-[#E68A00]"
                >
                  <FileText size={18} />
                  查看完整报告
                </Link>
                <Link
                  to={`/consultation/${localCompanion.id}/chat`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF9900] px-5 py-3 font-bold text-[#FF9900] transition hover:bg-[#FF9900] hover:text-black"
                >
                  <MessageCircle size={18} />
                  继续追问
                </Link>
                <button
                  type="button"
                  onClick={() => void handleShare(localCompanion)}
                  disabled={isSharing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#333333] px-5 py-3 font-bold text-[#CCCCCC] transition hover:border-[#FF9900] hover:text-[#FF9900] disabled:cursor-wait disabled:opacity-70"
                >
                  <Share2 size={18} />
                  {isSharing ? '生成中...' : '生成分享链接'}
                </button>
              </>
            ) : null}
          </div>
        </section>

        <ConsultationRecordShareErrorAlert shareError={shareError} />

        <section className="rounded-[1.75rem] border border-[#333333] bg-[#0F0F0F] p-6 md:p-8">
          <h2 className="mb-5 text-2xl font-bold">
            {viewState.kind === 'backend' ? '云端报告摘要' : '追问记录'}
          </h2>
          {viewState.kind === 'backend' ? (
            <>
              <p className="mb-5 text-sm leading-7 text-[#5B5960]">
                当前仅展示云端同步的报告摘要，不与本机追问历史合并。
              </p>
              <BackendRecordDetailSection backendRecord={viewState.backendRecord} />
            </>
          ) : viewState.thread.messages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/10 bg-[#efe7d8] p-6 text-[#5B5960]">
              暂无追问。你可以从这份报告继续发起新的问题。
            </div>
          ) : (
            <div className="space-y-4">
              {viewState.thread.messages.map((message) => (
                <article key={message.id} className="rounded-xl border border-black/10 bg-[#fffdf8] p-5">
                  <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                    <span className="font-bold text-[#8a4a2a]">{roleLabel[message.role]}</span>
                    <span className="text-[#7a7368]">{new Date(message.createdAt).toLocaleString('zh-CN')}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-8 text-[#17171B]">
                    {sanitizeDisplayProse(message.content) || '（内容已隐藏）'}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default ConsultationRecordDetailPage
