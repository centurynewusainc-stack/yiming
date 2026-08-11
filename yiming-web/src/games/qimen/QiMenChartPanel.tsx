import { motion } from 'framer-motion'
import type { Master } from '../../types'
import { formatDateTime, type QiMenChartData } from './logic'
import { NinePalaceBoard } from './NinePalaceBoard'

interface QiMenChartPanelProps {
  chart: QiMenChartData
  master: Master | null
  analyzing: boolean
  complete: boolean
  onAnalyze: () => void
  onSelectMaster: () => void
}

export function QiMenChartPanel({ chart, master, analyzing, complete, onAnalyze, onSelectMaster }: QiMenChartPanelProps) {
  const facts = [
    ['时间', formatDateTime(chart)],
    ['遁甲', `${chart.escapeType === 'yang' ? '阳' : '阴'}遁${chart.bureauNumber}局`],
    ['值符', chart.dutyChief],
    ['值使', chart.dutyDoor],
  ]
  return (
    <motion.section aria-label="奇门排盘结果" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#d9ad60]/25 bg-[#080c18]/90 shadow-[0_26px_80px_rgba(0,0,0,.45)]">
      <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] border-b border-white/[0.08] md:grid-cols-4 md:divide-y-0">{facts.map(([label, value]) => <div key={label} className="px-3 py-3 text-center"><span className="block text-[10px] tracking-[.16em] text-[#76717e]">{label}</span><strong className="mt-1 block whitespace-nowrap text-sm text-[#e8dfd1]">{value}</strong></div>)}</div>
      <div className="p-4 md:p-6"><NinePalaceBoard chart={chart} /></div>
      <div className="border-t border-white/[0.07] p-4">
        {master ? <button type="button" onClick={onAnalyze} disabled={analyzing || complete} className="w-full rounded-xl border border-[#efcf8d]/35 bg-gradient-to-r from-[#a96f2e] to-[#e1ba6d] px-5 py-3 font-semibold text-[#130f0b] disabled:cursor-not-allowed disabled:border-white/10 disabled:from-[#282b35] disabled:to-[#282b35] disabled:text-[#777985]">{analyzing ? `${master.name}正在解盘` : complete ? `${master.name}解盘完成` : `请${master.name}解盘`}</button> : <button type="button" onClick={onSelectMaster} className="w-full rounded-xl border border-[#d6aa5b]/35 bg-[#d6aa5b]/10 px-5 py-3 font-semibold text-[#e7c77f]">前往档案选择顾问</button>}
      </div>
    </motion.section>
  )
}
