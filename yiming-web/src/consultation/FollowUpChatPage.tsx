import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { hasSubstantialChartText, readSubstantialChartString } from '../games/shared/chartString'
import { CategoryActionHint } from './CategoryActionHint'
import ConsultationStepper from './ConsultationStepper'
import { serifFontFamily } from '../styles/designTokens'
import { MethodReadingBoundary } from './MethodReadingBoundary'
import { preferredStyleLabel } from './preferredStyle'
import { displayChartSignals, sanitizeDisplayProse } from './programSignals'
import {
  resolveRecordDisplayExplanation,
  resolveRecordSummarySignals,
} from './recordSummary'
import { categoryLabel } from './reportTemplate'
import { addFollowUp, reconcileStaleBaziConsultationThread } from './service'
import { getConsultationThread } from './storage'
import type { ConsultationThread } from './types'

const FollowUpChatPage = () => {
  const { threadId } = useParams<{ threadId: string }>()
  const location = useLocation()
  const [thread, setThread] = useState<ConsultationThread | null>(() => (threadId ? getConsultationThread(threadId) : null))
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [isReconciling, setIsReconciling] = useState(Boolean(threadId))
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
    // 补全档案返回时，对仍跳过排盘的八字咨询做同法重排；提交前会 await 同一 Promise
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
          <h1 className="mb-3 text-3xl font-bold">追问记录不存在</h1>
          <p className="mb-6 text-[#CCCCCC]">请从记录页重新选择一次咨询。</p>
          <Link to="/records" className="inline-flex rounded-xl bg-[#FF9900] px-6 py-3 font-bold text-black">
            返回记录
          </Link>
        </div>
      </main>
    )
  }

  const canSend =
    thread.isUnlocked &&
    hasSubstantialChartText(input.trim()) &&
    thread.followUpsRemaining > 0 &&
    !isReconciling

  const submitFollowUp = async (question: string) => {
    const substantialQuestion = readSubstantialChartString(question)

    if (!thread.isUnlocked || !substantialQuestion || thread.followUpsRemaining <= 0) {
      return
    }

    if (reconcilePromiseRef.current) {
      const reconciled = await reconcilePromiseRef.current
      if (reconciled) {
        setThread(reconciled)
      }
    }

    const current = getConsultationThread(thread.id) ?? thread
    if (!current.isUnlocked || current.followUpsRemaining <= 0) {
      return
    }

    const updatedThread = addFollowUp(current.id, substantialQuestion)

    if (!updatedThread) {
      setError('暂时无法追问，请稍后再试或检查浏览器存储权限')
      return
    }

    const refreshedThread = getConsultationThread(thread.id)

    setThread(refreshedThread ?? updatedThread)
    setInput('')
    setError('')
  }

  if (!thread.isUnlocked) {
    return (
      <main className="min-h-screen bg-black py-12 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-[#FF9900]/30 bg-[#111111] p-8 text-center shadow-2xl shadow-[#FF9900]/10">
          <p className="mb-3 text-sm font-semibold text-[#FF9900]">报告追问暂未开放</p>
          <h1 className="mb-4 text-3xl font-bold">请先解锁深度报告</h1>
          <p className="mb-6 leading-8 text-[#CCCCCC]">
            追问功能会结合完整报告内容继续分析。当前报告尚未解锁，请先返回报告页解锁深度报告后再继续追问。
          </p>
          <Link to={`/consultation/${thread.id}/report`} className="inline-flex rounded-xl bg-[#FF9900] px-6 py-3 font-bold text-black transition hover:bg-[#E68A00]">
            返回报告并解锁
          </Link>
        </div>
      </main>
    )
  }

  const programSignals = displayChartSignals(resolveRecordSummarySignals(thread))
  const programExplanation = resolveRecordDisplayExplanation(thread)

  return (
    <main className="min-h-screen bg-[#f6f0e4] py-12 text-[#17171B]">
      <div className="mx-auto max-w-5xl space-y-6">
        <ConsultationStepper current="chat" />
        <section className="rounded-[1.25rem] border border-black/10 bg-[#efe7d8] p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold tracking-[0.18em] text-[#8a7142]">报告追问</p>
            <span className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-xs text-[#8a4a2a]">
              {categoryLabel(thread.intake.category)}
            </span>
          </div>
          <h1 className="mb-4 text-3xl font-bold" style={{ fontFamily: serifFontFamily }}>继续把判断落到行动</h1>
          <p className="leading-8 text-[#5B5960]">
            原始问题：{sanitizeDisplayProse(thread.intake.question) || '（问题已隐藏）'}
          </p>
          <p className="mt-4 text-sm text-[#5B5960]">
            剩余追问次数：{thread.followUpsRemaining}
            {' · 表达风格：'}
            {preferredStyleLabel(thread.intake.preferredStyle)}
            {' · '}
            {thread.recommendation.label}
          </p>
          {isReconciling ? (
            <p className="mt-3 text-sm text-[#FFD699]" role="status">
              正在根据出生档案核对八字盘，完成后可继续追问。
            </p>
          ) : null}
          <MethodReadingBoundary
            method={thread.recommendation.method}
              className="mt-5 rounded-xl border border-black/10 bg-[#fffdf8] p-5 text-sm leading-7 text-[#5B5960]"
          />
          <CategoryActionHint category={thread.intake.category} className="mt-4 text-sm leading-7 text-[#AAAAAA]" />
          {programSignals.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-[#FF9900]/25 bg-black/40 p-5">
              <p className="text-xs font-bold tracking-[0.24em] text-[#FF9900]">程序盘面摘要</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {programSignals.map((signal) => (
                  <span
                    key={signal}
                    className="rounded-full border border-[#FF9900]/40 px-3 py-1 text-sm text-[#FF9900]"
                  >
                    {signal}
                  </span>
                ))}
              </div>
              {programExplanation ? (
                <p className="mt-3 text-sm leading-7 text-[#CCCCCC]">{programExplanation}</p>
              ) : null}
            </div>
          ) : null}
        </section>

        {thread.messages.length === 0 && (
          <section className="rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="mb-4 text-xl font-bold">建议追问</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {thread.fullReport.followUpSuggestions
                .map((suggestion) => sanitizeDisplayProse(suggestion))
                .filter(Boolean)
                .map((cleaned) => (
                <button
                  key={cleaned}
                  type="button"
                  onClick={() => void submitFollowUp(cleaned)}
                  disabled={thread.followUpsRemaining <= 0 || isReconciling}
                  className="rounded-lg border border-black/10 bg-[#efe7d8] p-4 text-left leading-7 text-[#5B5960] transition hover:border-[#a84b2a]/35 hover:text-[#17171B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cleaned}
                </button>
                ))}
            </div>
          </section>
        )}

        <section className="min-h-[320px] space-y-4 rounded-xl border border-black/10 bg-[#fffdf8] p-6">
          {thread.messages.length === 0 ? (
              <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-black/10 text-[#7a7368]">
              选择一个建议追问，或在下方输入你最想确认的问题。
            </div>
          ) : (
            thread.messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-5 py-4 leading-7 ${
                    message.role === 'user'
                      ? 'bg-[#17171B] text-[#f7f0dd]'
                      : 'border border-black/10 bg-[#efe7d8] text-[#5B5960]'
                  }`}
                >
                  {sanitizeDisplayProse(message.content) || '（内容已隐藏）'}
                </div>
              </div>
            ))
          )}
        </section>

        {thread.followUpsRemaining <= 0 && (
          <section className="rounded-xl border border-[#a84b2a]/25 bg-[#f6ecdf] p-5 text-[#5c4e33]">
            本次报告的追问次数已用完。后续可创建新的咨询，或等待正式解锁更多深度追问能力。
          </section>
        )}

        {error && (
          <p className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm font-semibold text-red-200" role="alert">
            {error}
          </p>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submitFollowUp(input)
          }}
          className="flex flex-col gap-3 rounded-xl border border-black/10 bg-[#fffdf8] p-4 sm:flex-row"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="输入你的追问，例如：我现在主动联系是否合适？"
            className="min-h-12 flex-1 rounded-xl border border-[#333333] bg-black px-4 text-white outline-none transition focus:border-[#FF9900]"
          />
          <button
            type="submit"
            disabled={!canSend}
            className="rounded-lg bg-[#17171B] px-6 py-3 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            发送追问
          </button>
        </form>
      </div>
    </main>
  )
}

export default FollowUpChatPage
