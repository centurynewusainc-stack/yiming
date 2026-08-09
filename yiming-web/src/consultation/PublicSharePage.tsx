import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { SharePageSummary } from './SharePage'
import { ShareSummaryView } from './SharePage'
import { preferProgramSignals, sanitizeBasisSignals, sanitizeDisplayProse } from './programSignals'
import { sanitizeConsultationSummary } from './recordSummary'
import { getShareSnapshot } from './shareApi'

const hiddenQuestionPreview = '匿名来访者 · 具体问题已隐藏'

const PublicSharePage = () => {
  const { snapshotId } = useParams<{ snapshotId: string }>()
  const [summary, setSummary] = useState<SharePageSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    const loadSnapshot = async () => {
      if (!snapshotId) {
        setErrorMessage('分享链接无效')
        setIsLoading(false)
        return
      }

      try {
        const snapshot = await getShareSnapshot(snapshotId)
        if (isCancelled) {
          return
        }

        setSummary({
          title: sanitizeDisplayProse(snapshot.title) || '一份咨询摘要',
          method: snapshot.method,
          methodLabel: snapshot.methodLabel,
          categoryLabel: snapshot.categoryLabel,
          preferredStyle: snapshot.preferredStyle,
          preferredStyleLabel: snapshot.preferredStyleLabel,
          conclusion: sanitizeConsultationSummary(snapshot.conclusion) || '当前已有一份可分享摘要。',
          basisSignals: preferProgramSignals(sanitizeBasisSignals(snapshot.basisSignals ?? [], 5)),
          translation: sanitizeConsultationSummary(snapshot.translation) || '这份摘要已做脱敏处理。',
          action: sanitizeConsultationSummary(snapshot.action) || '先从一个最小动作开始。',
          timeline: sanitizeConsultationSummary(snapshot.timeline) || '先观察近期变化。',
          posterHook: sanitizeDisplayProse(snapshot.posterHook) || '先稳住节奏，再看真实反馈',
          categoryActionHint: snapshot.categoryActionHint,
          originalQuestionPreview: hiddenQuestionPreview,
        })
        setErrorMessage(null)
      } catch (error) {
        if (isCancelled) {
          return
        }

        setErrorMessage(error instanceof Error ? error.message : '分享快照加载失败')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadSnapshot()

    return () => {
      isCancelled = true
    }
  }, [snapshotId])

  if (isLoading) {
    return (
      <main className="min-h-screen bg-black px-4 py-10 text-white">
        <section className="mx-auto max-w-xl rounded-[2rem] border border-[#333333] bg-[#0D0D0D] p-8 text-center">
          <h1 className="text-3xl font-black">正在加载分享摘要</h1>
          <p className="mt-4 leading-7 text-[#CCCCCC]">稍等一下，正在从云端读取这份可分享摘要。</p>
        </section>
      </main>
    )
  }

  if (!summary || errorMessage) {
    return (
      <main className="min-h-screen bg-black px-4 py-10 text-white">
        <section className="mx-auto max-w-xl rounded-[2rem] border border-[#333333] bg-[#0D0D0D] p-8 text-center">
          <h1 className="text-3xl font-black">这份摘要不可查看</h1>
          <p className="mt-4 leading-7 text-[#CCCCCC]">{errorMessage ?? '分享链接已失效或不存在。'}</p>
          <Link to="/consultation/new" className="mt-6 inline-flex rounded-2xl bg-[#FF9900] px-6 py-4 font-black text-black">
            开始咨询
          </Link>
        </section>
      </main>
    )
  }

  return <ShareSummaryView summary={summary} />
}

export default PublicSharePage
