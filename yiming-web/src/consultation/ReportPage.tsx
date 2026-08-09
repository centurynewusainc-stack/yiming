import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Share2 } from 'lucide-react'
import { CategoryActionHint } from './CategoryActionHint'
import ConsultationStepper from './ConsultationStepper'
import { categoryLabel, LOCKED_REPORT_SECTIONS } from './reportTemplate'
import { buildSpecializedReportModel } from './specializedReport/index'
import { canChartBaziConsultationIntake, reconcileStaleBaziConsultationThread, unlockConsultationThread } from './service'
import { getConsultationThread } from './storage'
import { MethodReadingBoundary } from './MethodReadingBoundary'
import { preferredStyleLabel } from './preferredStyle'
import { displayChartSignals, sanitizeDisplayProse } from './programSignals'
import { sanitizeConsultationSummary } from './recordSummary'
import {
  resolveRecordDisplayExplanation,
  resolveRecordSummarySignals,
} from './recordSummary'
import { readBaziSkippedReason } from '../games/bazi/chartAnchor'
import { hasSubstantialChartText } from '../games/shared/chartString'
import { serifFontFamily } from '../styles/designTokens'
import type { ConsultationThread } from './types'
import { BillingApiError, consumeDeepReportEntitlement } from '../subscription/billingApi'

const sanitizeReportText = (value: string): string => sanitizeConsultationSummary(value) || sanitizeDisplayProse(value)

const displayReportProse = (value: string, fallback: string): string =>
  sanitizeReportText(value) || fallback

const ReportPage = () => {
  const { threadId } = useParams<{ threadId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [thread, setThread] = useState<ConsultationThread | null>(() => (threadId ? getConsultationThread(threadId) : null))
  const [unlockError, setUnlockError] = useState<string | null>(null)
  const [isReconciling, setIsReconciling] = useState(false)
  const reconcilePromiseRef = useRef<Promise<ConsultationThread | null> | null>(null)

  useEffect(() => {
    if (!threadId) {
      setThread(null)
      setIsReconciling(false)
      reconcilePromiseRef.current = null
      return
    }

    let cancelled = false
    setIsReconciling(true)
    // 从换法/档案页返回时重读；若八字仍因缺出生跳过则同法重排；解锁/分享前 await 同一 Promise
    const promise = reconcileStaleBaziConsultationThread(threadId).then((next) => {
      const resolved = next ?? getConsultationThread(threadId)
      if (!cancelled) {
        setThread(resolved)
        setIsReconciling(false)
      }
      return resolved
    })
    reconcilePromiseRef.current = promise

    return () => {
      cancelled = true
    }
  }, [threadId, location.key])

  if (!thread) {
    return (
      <main className="min-h-screen bg-black py-12 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-[#333333] bg-[#111111] p-8 text-center">
          <h1 className="mb-3 text-3xl font-bold">报告不存在</h1>
          <p className="mb-6 text-[#CCCCCC]">没有找到对应咨询记录，请重新创建一次咨询。</p>
          <Link to="/consultation/new" className="inline-flex rounded-xl bg-[#FF9900] px-6 py-3 font-bold text-black">
            创建新咨询
          </Link>
        </div>
      </main>
    )
  }

  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const specializedReport = buildSpecializedReportModel(thread, report)
  const chartSignals = displayChartSignals(resolveRecordSummarySignals(thread))
  const chartExplanation = resolveRecordDisplayExplanation(thread)
  const method = thread.recommendation.method
  const baziSkippedReason =
    method === 'bazi' && !canChartBaziConsultationIntake(thread.intake)
      ? readBaziSkippedReason(thread.divinationData) ?? null
      : null

  const handleUnlock = async () => {
    if (isReconciling && reconcilePromiseRef.current) {
      const reconciled = await reconcilePromiseRef.current
      if (reconciled) {
        setThread(reconciled)
      }
    }

    const current = getConsultationThread(thread.id) ?? thread
    try {
      await consumeDeepReportEntitlement(current.id)
      setUnlockError(null)
    } catch (error) {
      setUnlockError(error instanceof BillingApiError ? error.message : '权益校验失败，请稍后重试')
      return
    }
    if (!unlockConsultationThread(current.id)) {
      return
    }

    setThread(getConsultationThread(thread.id) ?? current)
  }

  const handleShare = async () => {
    if (reconcilePromiseRef.current) {
      const reconciled = await reconcilePromiseRef.current
      if (reconciled) setThread(reconciled)
    }
    navigate(`/consultation/${thread.id}/share`)
  }

  return (
    <main className="min-h-screen bg-[#f6f0e4] pb-28 pt-6 text-[#17171B] md:py-12">
      <div className="mx-auto max-w-5xl space-y-5 px-1 md:space-y-6 md:px-0">
        <ConsultationStepper current="report" />
        <section className="rounded-[1.25rem] border border-black/10 bg-[#efe7d8] p-6 md:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold tracking-[0.2em] text-[#8a7142]">{report.divinationBasis.methodLabel} · 咨询报告</p>
            <span className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-xs text-[#8a4a2a]">
              {categoryLabel(thread.intake.category)}
            </span>
          </div>
          <h1
            className="mb-4 text-3xl font-bold leading-tight md:text-5xl"
            style={{ fontFamily: serifFontFamily }}
          >
            {sanitizeReportText(report.summary.title)}
          </h1>
          <div className="rounded-xl border border-black/10 bg-[#fffdf8] p-5">
            <p className="text-xs font-bold tracking-[0.24em] text-[#8a4a2a]">
              {sanitizeReportText(specializedReport.verdict.title)}
            </p>
            <p className="mt-3 text-xl font-bold leading-9 text-[#17171B]">
              {displayReportProse(
                specializedReport.verdict.conclusion,
                '当前摘要以程序盘面线索为主，完整结论解锁后查看。',
              )}
            </p>
          </div>
          <p className="mt-4 text-sm text-[#5B5960]">
            判断强度：{specializedReport.verdict.confidence} · 建议先看结论，再看依据，最后执行行动清单。
            {' · 表达风格：'}
            {preferredStyleLabel(thread.intake.preferredStyle)}
          </p>
          {isReconciling ? (
            <p className="mt-3 text-sm text-[#8a7142]">正在根据出生档案核对八字盘，完成后可解锁或分享。</p>
          ) : null}
          <CategoryActionHint category={thread.intake.category} />
        </section>

        {baziSkippedReason ? (
          <section
            role="status"
            className="rounded-xl border border-[#a84b2a]/25 bg-[#f6ecdf] p-5 text-sm leading-7 text-[#5c4e33]"
          >
            <p className="font-bold text-[#8a4a2a]">八字盘尚未生成</p>
            <p className="mt-2">{sanitizeReportText(baziSkippedReason)}</p>
            <p className="mt-2">补全性别与公历出生日期后，再发起咨询即可得到确定性四柱。</p>
            <Link
              to="/profile"
              className="mt-4 inline-flex rounded-lg bg-[#17171B] px-4 py-2 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
            >
              去补全本机档案
            </Link>
          </section>
        ) : null}

        <MethodReadingBoundary method={method} />

        {unlockError ? <p role="alert" className="rounded-xl border border-red-500/30 bg-red-50 p-4 text-sm text-red-800">{unlockError} <Link to="/pricing" className="ml-1 font-bold underline">查看权益方案</Link></p> : null}

        {!thread.isUnlocked ? (
          <section className="rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="mb-3 text-xl font-bold">程序盘面摘要（免费）</h2>
            <p className="mb-4 text-sm leading-7 text-[#5B5960]">
              以下为本地程序算出的关键字段摘要，深度解读与完整依据需解锁后查看。
            </p>
            <div className="mb-4 flex flex-wrap gap-2">
              {chartSignals.map((signal) => (
                <span key={signal} className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-sm text-[#8a4a2a]">
                  {signal}
                </span>
              ))}
            </div>
            <p className="mb-4 leading-8 text-[#5B5960]">
              {sanitizeReportText(chartExplanation || report.divinationBasis.explanation)}
            </p>
            {specializedReport.resultCard ? (
              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                {specializedReport.resultCard.items
                  .filter(
                    (item) =>
                      hasSubstantialChartText(sanitizeReportText(item.label)) &&
                      hasSubstantialChartText(sanitizeReportText(item.value)),
                  )
                  .slice(0, 6)
                  .map((item) => (
                  <div key={`${item.label}-${item.value}`} className="rounded-lg bg-[#efe7d8] p-3">
                    <p className="text-xs font-bold tracking-[0.2em] text-[#8a4a2a]">
                      {sanitizeReportText(item.label)}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#17171B]">
                      {sanitizeReportText(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            <p className="mb-6 rounded-lg bg-[#efe7d8] p-4 text-sm leading-7 text-[#5B5960]">
              <span className="text-[#8a4a2a]">近七天窗口：</span>
              {sanitizeReportText(report.timeline.sevenDays)}
            </p>
            <h3 className="mb-3 text-lg font-bold">深度报告待解锁</h3>
            <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {LOCKED_REPORT_SECTIONS.map((section) => (
                <div key={section} className="rounded-lg border border-black/10 bg-[#efe7d8] p-4 text-center text-[#5B5960]">
                  {section}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleUnlock()}
              disabled={isReconciling}
              className="w-full rounded-lg bg-[#17171B] px-6 py-4 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d] disabled:cursor-wait disabled:opacity-70"
            >
              使用可用权益解锁深度报告
            </button>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            {/* 观澜：盘面与依据（夜澜区） */}
            <div className="space-y-5">
            <p className="text-xs font-bold tracking-[0.3em] text-lan-300">观澜 · 盘面与依据</p>
            <section className="grid gap-6">
              <div className="rounded-2xl border border-lan-700/40 bg-void-900 p-6">
                <h2 className="mb-3 text-xl font-bold">
                  {sanitizeReportText(specializedReport.evidence.title)}
                </h2>
                <div className="mb-4 flex flex-wrap gap-2">
                  {specializedReport.evidence.items.map((signal) => (
                    <span key={signal} className="rounded-full border border-[#FF9900]/40 px-3 py-1 text-sm text-[#FF9900]">
                      {signal}
                    </span>
                  ))}
                </div>
                <p className="leading-8 text-[#CCCCCC]">
                  {sanitizeReportText(specializedReport.evidence.explanation)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                <h2 className="mb-3 text-xl font-bold">
                  {sanitizeReportText(specializedReport.translation.title)}
                </h2>
                <p className="leading-8 text-[#CCCCCC]">
                  {sanitizeReportText(specializedReport.translation.text)}
                </p>
              </div>
            </section>

            {report.knowledgeReferences?.length ? (
              <section className="rounded-2xl border border-lan-700/40 bg-void-900 p-6">
                <h2 className="mb-3 text-lg font-bold">本次引用的知识依据</h2>
                <div className="space-y-2 text-sm text-[#CCCCCC]">
                  {report.knowledgeReferences.map((reference) => (
                    <p key={`${reference.topicId}-${reference.version}`}>
                      <span className="font-semibold text-lan-300">{reference.title}</span>：{reference.matchReason}
                    </p>
                  ))}
                </div>
              </section>
            ) : null}

            {thread.usedMemoryEvents?.length ? (
              <section className="rounded-2xl border border-[#5b4a2f] bg-[#15120d] p-6">
                <h2 className="mb-3 text-lg font-bold">本次使用的历史上下文</h2>
                {thread.usedMemoryEvents.map((event) => (
                  <div key={event.id} className="mb-2">
                    <p className="text-sm text-[#CCCCCC]">{event.title}</p>
                    {event.reason ? <p className="text-xs text-[#888888]">使用原因：{event.reason}</p> : null}
                  </div>
                ))}
                <p className="mt-3 text-xs text-[#999999]">可在“我的档案”中关闭顾问引用、撤回确认、归档或永久删除对应内容。</p>
              </section>
            ) : null}

            {specializedReport.resultCard ? (
              <section className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                <h2 className="mb-4 text-xl font-bold">
                  {sanitizeReportText(specializedReport.resultCard.title)}
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {specializedReport.resultCard.items
                    .filter(
                      (item) =>
                        hasSubstantialChartText(sanitizeReportText(item.label)) &&
                        hasSubstantialChartText(sanitizeReportText(item.value)),
                    )
                    .map((item) => (
                    <div key={item.label} className="rounded-2xl bg-black p-4">
                      <p className="text-xs font-bold tracking-[0.2em] text-[#FF9900]">
                        {sanitizeReportText(item.label)}
                      </p>
                      <p className="mt-2 text-lg font-bold text-white">
                        {sanitizeReportText(item.value)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {specializedReport.whyThisMatters ? (
              <section className="grid gap-4">
                <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                  <h2 className="mb-3 text-xl font-bold">
                    {sanitizeReportText(specializedReport.whyThisMatters.title)}
                  </h2>
                  <p className="rounded-2xl bg-black p-4 text-sm leading-7 text-[#CCCCCC]">
                    {sanitizeReportText(specializedReport.whyThisMatters.summary)}
                  </p>
                  <ul className="mt-4 space-y-3 text-sm leading-7 text-[#CCCCCC]">
                    {specializedReport.whyThisMatters.reasons
                      .map(sanitizeReportText)
                      .filter(Boolean)
                      .map((item) => (
                      <li key={item} className="rounded-xl bg-black p-3">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                  <h2 className="mb-3 text-xl font-bold">
                    {sanitizeReportText(specializedReport.timing.title)}
                  </h2>
                  <p className="rounded-2xl bg-black p-4 text-sm leading-7 text-[#CCCCCC]">
                    {sanitizeReportText(specializedReport.timing.summary)}
                  </p>
                  <ul className="mt-4 space-y-3 text-sm leading-7 text-[#CCCCCC]">
                    {specializedReport.timing.reasons
                      .map(sanitizeReportText)
                      .filter(Boolean)
                      .map((item) => (
                      <li key={item} className="rounded-xl bg-black p-3">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}

            </div>
            {/* 拾级：行动与时间窗（曦金区） */}
            <div className="space-y-5">
            <p className="text-xs font-bold tracking-[0.3em] text-xi-500">拾级 · 行动与时间窗</p>
            <section className="grid gap-6">
              <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                <h2 className="mb-4 text-xl font-bold">误判提醒</h2>
                <ul className="space-y-3 text-[#CCCCCC]">
                  {specializedReport.warnings
                    .map(sanitizeReportText)
                    .filter(Boolean)
                    .map((warning) => (
                    <li key={warning} className="rounded-xl bg-black p-3">
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                <h2 className="mb-4 text-xl font-bold">依据对应建议</h2>
                <div className="space-y-4">
                  {specializedReport.actionLinks
                    .filter(
                      (item) =>
                        hasSubstantialChartText(sanitizeReportText(item.evidence)) &&
                        hasSubstantialChartText(sanitizeReportText(item.plainLanguage)) &&
                        hasSubstantialChartText(sanitizeReportText(item.action)),
                    )
                    .map((item, index) => (
                    <article key={`${item.evidence}-${index}`} className="rounded-2xl border border-[#242424] bg-black p-4">
                      <p className="text-xs font-bold tracking-[0.2em] text-[#FF9900]">关键依据 {index + 1}</p>
                      <p className="mt-2 font-bold text-white">
                        {sanitizeReportText(item.evidence)}
                      </p>
                      <p className="mt-3 text-sm leading-7 text-[#CCCCCC]">
                        {sanitizeReportText(item.plainLanguage)}
                      </p>
                      <div className="mt-3 rounded-xl bg-[#151515] p-3 text-sm font-medium text-[#F2F2F2]">
                        对应动作：{sanitizeReportText(item.action)}
                      </div>
                    </article>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-[#333333] p-3 text-sm text-[#999999]">
                  避免：{report.actionPlan.avoid.map(sanitizeReportText).filter(Boolean).join('；')}
                </div>
              </div>

              <div className="rounded-2xl border border-[#333333] bg-[#0B0B0B] p-6">
                <h2 className="mb-4 text-xl font-bold">时间窗口</h2>
                <div className="space-y-4 text-[#CCCCCC]">
                  {specializedReport.timing.windows
                    .filter(
                      (item) =>
                        hasSubstantialChartText(sanitizeReportText(item.label)) &&
                        hasSubstantialChartText(sanitizeReportText(item.text)),
                    )
                    .map((item) => (
                    <p key={item.label}>
                      <span className="text-[#FF9900]">{sanitizeReportText(item.label)}：</span>
                      {sanitizeReportText(item.text)}
                    </p>
                  ))}
                </div>
              </div>
            </section>
            </div>
          </div>
        )}

        <div className="hidden flex-col gap-3 sm:flex-row md:flex">
          {thread.isUnlocked ? (
            <Link to={`/consultation/${thread.id}/chat`} className="flex-1 rounded-xl border border-[#FF9900] px-6 py-4 text-center font-bold text-[#FF9900] transition hover:bg-[#FF9900] hover:text-black">
              继续追问
            </Link>
          ) : (
            <div className="flex-1 cursor-not-allowed rounded-xl border border-[#333333] bg-[#151515] px-6 py-4 text-center font-bold text-[#777777]">
              解锁后可继续追问
            </div>
          )}
          <Link to="/records" className="flex-1 rounded-xl border border-[#333333] px-6 py-4 text-center font-bold text-[#CCCCCC] transition hover:border-[#FF9900] hover:text-white">
            查看记录
          </Link>
          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={isReconciling}
            className="flex-1 rounded-xl border border-[#333333] px-6 py-4 text-center font-bold text-[#CCCCCC] transition hover:border-[#FF9900] hover:text-white disabled:cursor-wait disabled:opacity-70"
          >
            预览并生成分享链接
          </button>
        </div>

        <div className="page-action-bar-mobile fixed inset-x-0 bottom-0 z-30 border-t border-[#2A2A2A] bg-black/92 px-4 py-3 backdrop-blur md:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-[1fr_auto] gap-3">
            {thread.isUnlocked ? (
              <Link to={`/consultation/${thread.id}/chat`} className="rounded-2xl bg-[#FF9900] px-5 py-4 text-center font-black text-black">
                继续追问
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleUnlock()}
                disabled={isReconciling}
                className="rounded-2xl bg-[#FF9900] px-5 py-4 text-center font-black text-black disabled:cursor-wait disabled:opacity-70"
              >
                解锁深度报告
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="预览分享摘要"
              disabled={isReconciling}
              className="inline-flex items-center justify-center rounded-2xl border border-[#333333] px-4 text-[#FF9900] disabled:cursor-wait disabled:opacity-70"
            >
              <Share2 size={22} />
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

export default ReportPage
