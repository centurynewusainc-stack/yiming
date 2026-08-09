import { useMemo } from 'react'
import type { PreciseBirthMoment } from '../time/preciseBirthMoment'
import { compareTimePolicies } from '../time/timePolicyComparison'

export function BirthTimePolicyPreview({ moment }: { moment?: PreciseBirthMoment }) {
  const result = useMemo(() => { if (!moment?.location) return null; try { return compareTimePolicies(moment) } catch { return null } }, [moment])
  if (!result) return null
  const rows=[['民用时间',result.civil],['地方平太阳时',result.meanSolar],['地方真太阳时',result.apparentSolar]] as const
  return <section className="mt-5 rounded-xl border border-[#FF9900]/25 bg-[#151515] p-5"><h3 className="font-bold text-white">时间政策并列比较</h3><p className="mt-2 text-xs leading-6 text-[#999]">这里只展示差异，不会自动用太阳时覆盖档案。</p><div className="mt-4 grid gap-3 md:grid-cols-3">{rows.map(([label,item])=><div key={label} className="rounded-lg border border-[#333] bg-black p-4"><p className="text-xs text-[#aaa]">{label}</p><p className="mt-2 font-bold text-white">{item.localDate} {item.localTime}</p><p className="mt-1 text-xs text-[#FFB84D]">{item.hourBranch}时 · 相对民用 {item.correctionMinutesFromCivil>=0?'+':''}{item.correctionMinutesFromCivil} 分钟</p></div>)}</div>{result.boundaries.slice(1).map((item)=><p key={item} className="mt-3 text-xs leading-6 text-amber-200">· {item}</p>)}</section>
}
