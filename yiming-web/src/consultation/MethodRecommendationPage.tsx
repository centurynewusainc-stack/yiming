import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { MethodReadingBoundary } from './MethodReadingBoundary'
import ConsultationStepper from './ConsultationStepper'
import { serifFontFamily } from '../styles/designTokens'
import { preferredStyleLabel } from './preferredStyle'
import { CategoryActionHint } from './CategoryActionHint'
import { displayChartSignals, sanitizeDisplayProse } from './programSignals'
import {
  resolveRecordDisplayExplanation,
  resolveRecordSummarySignals,
} from './recordSummary'
import { categoryLabel } from './reportTemplate'
import { canChartBaziConsultationIntake, reconcileStaleBaziConsultationThread, switchConsultationMethod } from './service'
import { getConsultationThread } from './storage'
import type { ConsultationMethod, ConsultationThread } from './types'

const MethodRecommendationPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { threadId } = useParams<{ threadId: string }>()
  const [thread, setThread] = useState<ConsultationThread | null>(() =>
    threadId ? getConsultationThread(threadId) : null,
  )
  const [switchingMethod, setSwitchingMethod] = useState<ConsultationMethod | null>(null)
  const [switchError, setSwitchError] = useState('')

  useEffect(() => {
    if (!threadId) {
      setThread(null)
      return
    }

    let cancelled = false
    // 补全档案返回时，对仍跳过排盘的八字咨询做同法重排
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
      <main className="min-h-screen bg-black py-12 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-[#333333] bg-[#111111] p-8 text-center">
          <h1 className="mb-3 text-3xl font-bold">未找到这次咨询</h1>
          <p className="mb-6 text-[#CCCCCC]">咨询记录可能已被清理，请重新提交问题。</p>
          <Link to="/consultation/new" className="inline-flex rounded-xl bg-[#FF9900] px-6 py-3 font-bold text-black">
            创建新咨询
          </Link>
        </div>
      </main>
    )
  }

  const { recommendation, intake } = thread
  const isHabitContinuation = recommendation.reason.includes('延续你上次习惯')
  const styleLabel = preferredStyleLabel(intake.preferredStyle)
  const topicLabel = categoryLabel(intake.category)
  const programSignals = displayChartSignals(resolveRecordSummarySignals(thread))
  const programExplanation = resolveRecordDisplayExplanation(thread)
  const baziNeedsBirth = recommendation.method === 'bazi' && !canChartBaziConsultationIntake(intake)

  const handleSwitchMethod = async (method: ConsultationMethod) => {
    if (switchingMethod) return
    setSwitchingMethod(method)
    setSwitchError('')
    try {
      const updated = await switchConsultationMethod(thread.id, method)
      if (!updated) {
        setSwitchError('切换方法失败，请稍后重试')
        return
      }
      setThread(updated)
    } catch (error) {
      setSwitchError(error instanceof Error ? error.message : '切换方法失败，请稍后重试')
    } finally {
      setSwitchingMethod(null)
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f0e4] py-12 text-[#17171B]">
      <div className="mx-auto max-w-5xl space-y-6">
        <ConsultationStepper current="method" />
        <section className="rounded-[1.25rem] border border-black/10 bg-[#efe7d8] p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold tracking-[0.18em] text-[#8a7142]">推荐方法</p>
            <span className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-xs text-[#8a4a2a]">{topicLabel}</span>
          </div>
          <h1 className="mb-4 text-4xl font-bold" style={{ fontFamily: serifFontFamily }}>
            {recommendation.label}
          </h1>
          {isHabitContinuation ? (
            <p className="mb-3 inline-flex rounded-full border border-[#a84b2a]/30 px-3 py-1 text-xs font-bold tracking-[0.18em] text-[#8a4a2a]">
              延续本机习惯
            </p>
          ) : null}
          <p className="mb-3 text-sm text-[#5B5960]">
            表达风格：
            <span className="ml-2 rounded-full border border-[#a84b2a]/25 px-2 py-0.5 text-[#8a4a2a]">{styleLabel}</span>
          </p>
          <p className="leading-8 text-[#5B5960]">{recommendation.reason}</p>
          <CategoryActionHint category={intake.category} />
        </section>

        {baziNeedsBirth ? (
          <section
            role="status"
            className="rounded-xl border border-[#a84b2a]/25 bg-[#f6ecdf] p-5 text-sm leading-7 text-[#5c4e33]"
          >
              <p className="font-bold text-[#8a4a2a]">八字需要出生信息才能排盘</p>
            <p className="mt-2">当前缺少性别或公历出生日期，继续生成报告只会得到跳过提示，不会有确定性四柱。</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/profile"
                className="inline-flex rounded-lg bg-[#17171B] px-4 py-2 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
              >
                去补全本机档案
              </Link>
              <Link
                to="/consultation/new"
                className="inline-flex rounded-lg border border-[#a84b2a]/30 px-4 py-2 font-bold text-[#8a4a2a] transition hover:bg-[#f6ecdf]"
              >
                返回重填后提问
              </Link>
            </div>
          </section>
        ) : null}

        <MethodReadingBoundary
          method={recommendation.method}
          className="rounded-xl border border-black/10 bg-[#fffdf8] p-5 text-sm leading-7 text-[#5B5960]"
        />

        {programSignals.length > 0 ? (
          <section className="rounded-xl border border-black/10 bg-[#f4eee4] p-5">
            <p className="text-xs font-bold tracking-[0.24em] text-[#8a4a2a]">程序盘面摘要</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {programSignals.map((signal) => (
                <span
                  key={signal}
                  className="rounded-full border border-[#a84b2a]/25 px-3 py-1 text-sm text-[#8a4a2a]"
                >
                  {signal}
                </span>
              ))}
            </div>
            {programExplanation ? (
              <p className="mt-3 text-sm leading-7 text-[#5B5960]">{programExplanation}</p>
            ) : null}
          </section>
        ) : null}

        <section className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="mb-3 text-xl font-bold">原始问题</h2>
            <p className="leading-8 text-[#17171B]">
              {sanitizeDisplayProse(thread.intake.question) || '（问题已隐藏）'}
            </p>
            {sanitizeDisplayProse(thread.intake.background) ? (
              <p className="mt-4 rounded-lg bg-[#efe7d8] p-4 leading-7 text-[#5B5960]">
                {sanitizeDisplayProse(thread.intake.background)}
              </p>
            ) : null}          </div>

          <div className="rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="mb-4 text-xl font-bold">备选方法</h2>
            <p className="mb-4 text-sm leading-6 text-[#5B5960]">可手动切换；切换后会按新方法重生本机盘面与报告。</p>
            <div className="space-y-3">
              {recommendation.alternatives.map((alternative) => (
                <div key={alternative.method} className="rounded-lg border border-black/10 bg-[#efe7d8] p-4">
                  <p className="font-semibold text-[#8a4a2a]">{alternative.label}</p>
                  <p className="mt-2 text-sm leading-6 text-[#5B5960]">{alternative.reason}</p>
                  <button
                    type="button"
                    disabled={Boolean(switchingMethod)}
                    onClick={() => void handleSwitchMethod(alternative.method)}
                    className="mt-3 rounded-lg border border-[#a84b2a]/25 px-3 py-2 text-sm font-bold text-[#8a4a2a] transition hover:bg-[#fffdf8] disabled:cursor-wait disabled:opacity-60"
                  >
                    {switchingMethod === alternative.method ? '切换中…' : `改用${alternative.label}`}
                  </button>
                </div>
              ))}
            </div>
            {switchError ? <p className="mt-3 text-sm text-[#FF6B6B]">{switchError}</p> : null}
          </div>
        </section>

        <button
          type="button"
          onClick={() => navigate(`/consultation/${thread.id}/report`)}
          className="w-full rounded-lg bg-[#17171B] px-6 py-4 font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
        >
          查看咨询报告
        </button>
      </div>
    </main>
  )
}

export default MethodRecommendationPage
