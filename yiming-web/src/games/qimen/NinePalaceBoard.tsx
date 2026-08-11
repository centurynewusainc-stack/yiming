import { motion } from 'framer-motion'
import { isGoodDoor, isGoodStar, type QiMenChartData } from './logic'

const layout = [4, 9, 2, 3, 5, 7, 8, 1, 6]
const palaceName: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' }
const palaceElement: Record<number, string> = { 1: '水', 2: '土', 3: '木', 4: '木', 5: '土', 6: '金', 7: '金', 8: '土', 9: '火' }
const elementColor: Record<string, string> = { 木: '#67c98b', 火: '#ef7d73', 土: '#c49a68', 金: '#e7c477', 水: '#75aeea' }

export function NinePalaceBoard({ chart }: { chart: QiMenChartData }) {
  return (
    <div aria-label="奇门九宫盘" className="grid aspect-square w-full grid-cols-3 overflow-hidden rounded-xl border border-[#e0bd76]/40 bg-[#060914] shadow-[0_0_55px_rgba(108,72,150,.16)]">
      {layout.map((position, index) => {
        const palace = chart.palaces.find((item) => item.position === position)
        if (!palace) return <div key={position} />
        const favorable = isGoodDoor(palace.door) || isGoodStar(palace.star)
        const element = palaceElement[position]
        const accent = elementColor[element]
        return (
          <motion.article key={position} aria-label={`${palaceName[position]}宫 ${element}`} initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * .035 }} className="relative min-w-0 border border-white/[0.08] p-2.5 md:p-3" style={{ background: palace.isCenter ? 'radial-gradient(circle,rgba(216,169,85,.16),rgba(15,17,29,.94) 70%)' : favorable ? 'linear-gradient(145deg,rgba(45,73,68,.24),rgba(11,14,26,.96))' : 'linear-gradient(145deg,rgba(21,24,40,.94),rgba(8,10,21,.98))' }}>
            <div className="flex items-start justify-between gap-2"><span className="text-[10px] tracking-wider text-[#8f8998] md:text-xs">{palace.deity}</span><span className="text-[10px] text-[#706b77] md:text-xs">{palace.earthStem}</span></div>
            <div className="absolute inset-0 grid place-items-center"><span className="font-serif text-3xl font-black md:text-5xl" style={{ color: accent, textShadow: `0 0 20px ${accent}55` }}>{palaceName[position]}</span></div>
            <div className="absolute bottom-2.5 left-2.5 flex flex-col gap-0.5 text-[10px] md:text-xs"><strong className="text-[#eee9e3]">{palace.heavenStem}</strong><span className={isGoodStar(palace.star) ? 'text-[#e7c477]' : 'text-[#a8a2af]'}>{palace.star}</span><span className={isGoodDoor(palace.door) ? 'text-[#ef9b8f]' : 'text-[#a8a2af]'}>{palace.door}</span></div>
            <span className="absolute bottom-2.5 right-2.5 rounded border px-1.5 py-0.5 text-[9px] font-semibold md:text-[10px]" style={{ color: accent, borderColor: `${accent}66`, background: `${accent}12` }}>{element}</span>
          </motion.article>
        )
      })}
    </div>
  )
}
