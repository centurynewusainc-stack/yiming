import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import MethodGlyph from '../../components/ambient/MethodGlyph'
import { MethodProgressVisual } from '../../components/ambient/MethodProgressVisual'
import { ErrorToast, StreamingMarkdown, useAutoScroll } from '../../components/common'
import { CategoryActionHint } from '../../consultation/CategoryActionHint'
import { MethodReadingBoundary } from '../../consultation/MethodReadingBoundary'
import { addRecord } from '../../core/history'
import { getRandomQuestions } from '../../core/quickQuestions'
import { useMaster, useUI } from '../../core/store'
import { getAIAnalysisStream } from '../../masters/service'
import { serifFontFamily } from '../../styles/designTokens'
import type { DivinationRecord } from '../../types'
import { inferGameConsultationCategory } from '../inferGameCategory'
import { recordGameMemory } from '../recordGameMemory'
import { hasSubstantialChartText, readSubstantialChartString } from '../shared/chartString'
import { generateQiMenChart, type QiMenChartData } from './logic'
import { QiMenChartPanel } from './QiMenChartPanel'
import { QiMenControls } from './QiMenControls'
import { buildQimenAnalysisPayload, getBeijingWallClock } from './qimenPageModel'

export default function QiMenPage() {
  const [question, setQuestion] = useState('')
  const [selectedTime, setSelectedTime] = useState(getBeijingWallClock)
  const [useCurrentTime, setUseCurrentTime] = useState(true)
  const [chart, setChart] = useState<QiMenChartData | null>(null)
  const [generating, setGenerating] = useState(false)
  const [analysis, setAnalysis] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisComplete, setAnalysisComplete] = useState(false)
  const [quickQuestions] = useState(() => getRandomQuestions('qimen', 3))
  const generationTimer = useRef<number | null>(null)
  const { selectedMaster } = useMaster()
  const { error, setError } = useUI()
  const navigate = useNavigate()
  const { contentRef } = useAutoScroll({ isAnalyzing: analyzing, content: analysis })

  useEffect(() => () => {
    if (generationTimer.current !== null) window.clearTimeout(generationTimer.current)
  }, [])

  useEffect(() => {
    if (!error) return
    const timer = window.setTimeout(() => setError(null), 4_000)
    return () => window.clearTimeout(timer)
  }, [error, setError])

  const resetReading = () => {
    setChart(null)
    setAnalysis('')
    setAnalysisComplete(false)
  }

  const startDivination = (requestedQuestion = question) => {
    const normalizedQuestion = readSubstantialChartString(requestedQuestion)
    if (!normalizedQuestion) {
      setError('请输入您要咨询的问题')
      return
    }
    setQuestion(normalizedQuestion)
    resetReading()
    setGenerating(true)
    const targetTime = useCurrentTime ? getBeijingWallClock() : selectedTime
    if (generationTimer.current !== null) window.clearTimeout(generationTimer.current)
    generationTimer.current = window.setTimeout(() => {
      try {
        setChart(generateQiMenChart(targetTime))
      } catch {
        setError('起盘失败，请核对时间后重试')
      } finally {
        setGenerating(false)
        generationTimer.current = null
      }
    }, 900)
  }

  const changeTimeMode = (current: boolean) => {
    setUseCurrentTime(current)
    if (current) setSelectedTime(getBeijingWallClock())
    resetReading()
  }

  const analyze = async () => {
    const normalizedQuestion = readSubstantialChartString(question)
    if (!chart) return setError('请先进行起盘')
    if (!normalizedQuestion) return setError('请输入咨询问题')
    if (!selectedMaster) return setError('请先在档案中选择一位顾问')
    setAnalyzing(true)
    setAnalysisComplete(false)
    setAnalysis('')
    setError(null)
    const payload = buildQimenAnalysisPayload(chart, normalizedQuestion)
    try {
      const result = await getAIAnalysisStream(payload, selectedMaster, 'qimen', undefined, (text) => {
        if (hasSubstantialChartText(text)) setAnalysis(text)
      })
      const finalText = readSubstantialChartString(result) ?? ''
      if (finalText) setAnalysis(finalText)
      const record: DivinationRecord = {
        id: `qimen-${Date.now()}`,
        type: 'qimen',
        timestamp: Date.now(),
        data: payload,
        master: { id: selectedMaster.id, name: selectedMaster.name, description: selectedMaster.description },
        analysis: finalText,
      }
      await addRecord(record)
      try {
        recordGameMemory({
          threadId: `game_${record.id}`,
          category: inferGameConsultationCategory(normalizedQuestion),
          method: 'qimen',
          title: normalizedQuestion.slice(0, 24) || `${chart.dutyChief}${chart.dutyDoor}`,
          createdAt: record.timestamp,
          divinationData: payload,
          question: normalizedQuestion,
        })
      } catch {
        // Timeline persistence is supplementary; the reading remains available locally.
      }
      setAnalysisComplete(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '解盘过程中发生错误')
    } finally {
      setAnalyzing(false)
    }
  }

  const category = hasSubstantialChartText(question) ? inferGameConsultationCategory(question) : 'fortune'

  return (
    <main className="divination-page theme-qimen min-h-screen bg-[#050712] px-4 py-10 text-white md:py-14">
      <motion.div className="mx-auto max-w-7xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <header className="mx-auto mb-8 max-w-3xl text-center">
          <div className="mb-3 flex justify-center text-[#d8b36b]"><MethodGlyph method="qimen" size={36} /></div>
          <h1 className="text-4xl font-bold text-[#f3e9d8] md:text-5xl" style={{ fontFamily: serifFontFamily }}>奇门遁甲</h1>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-[#9c96a4]">以起局时间审视局数、值符、值使与用神落宫，先辨时空结构，再讨论行动次序。</p>
          <div className="mt-5 space-y-3 text-left"><MethodReadingBoundary method="qimen" /><CategoryActionHint category={category} className="text-sm leading-7 text-[#aaa4b2]" /></div>
        </header>

        <div className="space-y-7">
          <QiMenControls question={question} selectedTime={selectedTime} useCurrentTime={useCurrentTime} busy={generating} quickQuestions={quickQuestions} onQuestionChange={setQuestion} onSubmit={() => startDivination()} onQuickStart={startDivination} onTimeModeChange={changeTimeMode} onTimeChange={(date) => { setSelectedTime(date); setUseCurrentTime(false); resetReading() }} />

          {generating ? <section aria-label="正在起盘" className="mx-auto flex min-h-80 max-w-3xl flex-col items-center justify-center rounded-2xl border border-[#d6aa5b]/20 bg-[#090d1b]/80 p-6"><h2 className="mb-5 font-serif text-xl text-[#e7cb91]">奇门起局，九宫布列</h2><div className="h-[260px] w-full max-w-xl overflow-hidden rounded-xl border border-white/10 bg-[#070a15]"><MethodProgressVisual method="qimen" label="正在排布九宫与值符值使" /></div></section> : null}

          {chart && !generating ? <QiMenChartPanel chart={chart} master={selectedMaster} analyzing={analyzing} complete={analysisComplete} onAnalyze={() => { void analyze() }} onSelectMaster={() => navigate('/profile')} /> : null}

          {analysis ? <section ref={contentRef} aria-label="奇门解盘正文" className="mx-auto max-w-3xl rounded-2xl border border-[#8d6ab0]/25 bg-[#0b0e1c]/85 p-5 shadow-2xl md:p-7"><StreamingMarkdown content={analysis} showCursor={analyzing && !analysisComplete} isStreaming={analyzing} /></section> : null}
        </div>
      </motion.div>
      <ErrorToast isVisible={Boolean(error)} message={error || ''} onClose={() => setError(null)} />
    </main>
  )
}
