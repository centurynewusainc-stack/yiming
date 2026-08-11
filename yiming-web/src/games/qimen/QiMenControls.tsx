import { Clock3 } from 'lucide-react'
import { motion } from 'framer-motion'
import { hasSubstantialChartText } from '../shared/chartString'
import { formatDateTimeInput } from './qimenPageModel'

interface QiMenControlsProps {
  question: string
  selectedTime: Date
  useCurrentTime: boolean
  busy: boolean
  quickQuestions: string[]
  onQuestionChange: (question: string) => void
  onSubmit: () => void
  onQuickStart: (question: string) => void
  onTimeModeChange: (current: boolean) => void
  onTimeChange: (date: Date) => void
}

export function QiMenControls(props: QiMenControlsProps) {
  const canSubmit = !props.busy && hasSubstantialChartText(props.question)
  return (
    <section aria-label="奇门起盘条件" className="rounded-2xl border border-white/10 bg-[#0b1020]/75 p-5 shadow-2xl backdrop-blur-xl md:p-7">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="qimen-question">咨询问题</label>
        <input id="qimen-question" value={props.question} onChange={(event) => props.onQuestionChange(event.target.value)} disabled={props.busy} placeholder="请输入想通过时局推演的问题" className="h-12 min-w-0 flex-1 rounded-xl border border-[#d6aa5b]/25 bg-[#080b16]/90 px-4 text-base text-[#f1ece3] outline-none transition focus:border-[#e0bb75]/70 focus:ring-2 focus:ring-[#d6aa5b]/10" />
        <motion.button type="button" onClick={props.onSubmit} disabled={!canSubmit} whileHover={canSubmit ? { y: -2 } : undefined} whileTap={canSubmit ? { scale: .98 } : undefined} className="h-12 rounded-xl border border-[#efcf8d]/40 bg-gradient-to-r from-[#b17b35] to-[#e0b764] px-7 font-semibold text-[#130f0b] shadow-[0_8px_28px_rgba(202,151,70,.22)] disabled:cursor-not-allowed disabled:border-white/10 disabled:from-[#292c35] disabled:to-[#292c35] disabled:text-[#777985]">{props.busy ? '正在排布九宫' : '开始起盘'}</motion.button>
      </div>

      <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 text-[#827d89]">可从这些问题开始</span>
        {props.quickQuestions.map((item) => <button type="button" key={item} disabled={props.busy} onClick={() => props.onQuickStart(item)} className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[#b9b2c1] transition hover:border-[#d6aa5b]/35 hover:text-[#ecd29b] disabled:opacity-40">{item}</button>)}
      </div>

      <fieldset className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center gap-4 border-0 p-0 text-sm text-[#aaa4b2]">
        <legend className="sr-only">起盘时间</legend>
        <span className="inline-flex items-center gap-2 text-[#d4ad68]"><Clock3 aria-hidden size={17} />起盘时间</span>
        <label className="inline-flex cursor-pointer items-center gap-2"><input type="radio" name="qimen-time" checked={props.useCurrentTime} onChange={() => props.onTimeModeChange(true)} disabled={props.busy} />当前北京时间</label>
        <label className="inline-flex cursor-pointer items-center gap-2"><input type="radio" name="qimen-time" checked={!props.useCurrentTime} onChange={() => props.onTimeModeChange(false)} disabled={props.busy} />自选时间</label>
        {!props.useCurrentTime ? <input aria-label="自选起盘时间" type="datetime-local" value={formatDateTimeInput(props.selectedTime)} onChange={(event) => props.onTimeChange(new Date(event.target.value))} disabled={props.busy} className="rounded-lg border border-white/10 bg-[#080b16] px-3 py-2 text-[#ded8e1] [color-scheme:dark] outline-none focus:border-[#d6aa5b]/45" /> : null}
      </fieldset>
    </section>
  )
}
