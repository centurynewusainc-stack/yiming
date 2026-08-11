import type { ReactElement } from 'react'
import {
  Bar, CartesianGrid, Cell, ComposedChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { KlineData } from '../logic'
import { prepareKlineData } from './klineChartModel'
import type { KlineDirection, PreparedKlineData } from './klineChartModel'

interface KlineChartProps { data: KlineData[]; height?: number }

const candleColor = (direction: KlineDirection) => direction === 'rising' ? '#58d39b' : direction === 'falling' ? '#ef6f78' : '#d7aa5f'

interface TooltipPayload { payload: PreparedKlineData }
function ReadingTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  const row = active ? payload?.[0]?.payload : undefined
  if (!row) return null
  const accent = candleColor(row.direction)
  return (
    <aside style={{ width: 278, padding: 16, borderRadius: 12, color: '#d7d2dc', border: `1px solid ${accent}66`, background: 'linear-gradient(145deg,rgba(15,18,33,.97),rgba(7,9,20,.98))', boxShadow: '0 20px 50px rgba(0,0,0,.5)', backdropFilter: 'blur(12px)' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <strong style={{ color: '#f5eee3', fontSize: 16 }}>{row.year} {row.yearGanZhi}年 · {row.age}岁</strong>
        <span style={{ padding: '2px 7px', borderRadius: 999, color: accent, background: `${accent}1f`, fontSize: 11 }}>{row.summary} {row.direction === 'rising' ? '▲' : row.direction === 'falling' ? '▼' : '—'}</span>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px', margin: 0, fontSize: 12 }}>
        {[['大运', row.daYun], ['开盘', row.open], ['收盘', row.close], ['最高', row.high], ['最低', row.low]].map(([label, value]) => <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><dt style={{ color: '#8f8999' }}>{label}</dt><dd style={{ margin: 0, color: '#e9e4eb' }}>{value}</dd></div>)}
      </dl>
      <p style={{ margin: '12px 0 0', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,.08)', color: '#96909f', fontSize: 11, lineHeight: 1.55 }}>{row.wuxingAnalysis}</p>
    </aside>
  )
}

interface CandleProps { x: number; y: number; width: number; height: number; payload: PreparedKlineData }
function CandleGlyph({ x = 0, y = 0, width = 0, height = 0, payload }: Partial<CandleProps>): ReactElement | null {
  if (!payload) return null
  const { open, close, high, low, direction } = payload
  const bodyTop = Math.max(open, close)
  const bodyBottom = Math.min(open, close)
  const valueSpan = Math.max(bodyTop - bodyBottom, 1)
  const pixelsPerPoint = Math.max(height, 2) / valueSpan
  const top = y - (high - bodyTop) * pixelsPerPoint
  const bottom = y + Math.max(height, 2) + (bodyBottom - low) * pixelsPerPoint
  const center = x + width / 2
  const color = candleColor(direction)
  return <g aria-hidden="true"><line x1={center} x2={center} y1={top} y2={bottom} stroke={color} strokeWidth={1.4} opacity={.9} /><rect x={x} y={y} width={Math.max(width, 2)} height={Math.max(height, 2)} rx={1.5} fill={color} stroke="#fff" strokeOpacity={.12} /></g>
}

const Legend = () => <div aria-label="图例" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: '#aaa4b1', fontSize: 12 }}>
  {[['#58d39b', '吉运（涨）'], ['#ef6f78', '凶运（跌）'], ['#d7aa5f', '持平']].map(([color, label]) => <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><i style={{ width: 9, height: 9, borderRadius: 2, background: color, boxShadow: `0 0 10px ${color}55` }} />{label}</span>)}
</div>

export function KlineChart({ data, height = 500 }: KlineChartProps) {
  const rows = prepareKlineData(data)
  const decadeMarkers = rows.filter(({ age }) => age % 10 === 0)
  return (
    <section aria-label="人生流年大运K线图" style={{ width: '100%', padding: 24, borderRadius: 16, border: '1px solid rgba(215,170,95,.2)', background: 'radial-gradient(circle at 60% 0%,rgba(100,65,150,.12),transparent 40%),linear-gradient(145deg,rgba(15,18,35,.94),rgba(7,9,20,.98))', boxShadow: 'inset 0 1px rgba(255,255,255,.025),0 18px 48px rgba(0,0,0,.22)' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18, marginBottom: 20 }}><h3 style={{ margin: 0, color: '#f0d59a', fontSize: 20, fontFamily: 'var(--font-serif, serif)' }}>人生流年大运 K 线</h3><Legend /></header>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 18, right: 26, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="rgba(255,255,255,.08)" strokeDasharray="2 6" vertical={false} />
            <XAxis axisLine={false} dataKey="age" interval={9} tick={{ fontSize: 11, fill: '#8f8999' }} tickFormatter={(value) => String(value)} tickLine={false} label={{ value: '年龄', position: 'insideBottomRight', offset: -10, fill: '#777181' }} />
            <YAxis axisLine={false} domain={[0, 100]} tick={{ fontSize: 11, fill: '#8f8999' }} tickLine={false} label={{ value: '运势分', angle: -90, position: 'insideLeft', fill: '#777181' }} />
            <Tooltip content={<ReadingTooltip />} cursor={{ fill: 'rgba(215,170,95,.035)' }} />
            <ReferenceLine y={60} stroke="rgba(215,170,95,.28)" strokeDasharray="4 5" />
            {decadeMarkers.map(({ age }) => <ReferenceLine key={age} x={age} stroke="rgba(255,255,255,.055)" />)}
            <Bar dataKey="range" isAnimationActive animationDuration={1200} shape={<CandleGlyph />}>
              {rows.map((row) => <Cell key={`${row.year}-${row.age}`} fill={candleColor(row.direction)} />)}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div aria-label="大运阶段" style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(decadeMarkers.length, 1)}, minmax(0,1fr))`, gap: 4, marginTop: 10, color: '#7f7988', fontSize: 11, textAlign: 'center' }}>
        {decadeMarkers.map(({ age, daYun }) => <span key={`${age}-${daYun}`}>{daYun}运</span>)}
      </div>
    </section>
  )
}
