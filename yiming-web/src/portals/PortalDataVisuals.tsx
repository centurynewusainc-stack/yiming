import { useId } from 'react'
import type { AnnualReading } from '../core/destinyReading'
import type { BaZiChartData } from '../games/bazi/types'
import type { DestinyTimeSignal } from '../types/destinyTime'
import type { AstrologyCoreChart } from '../games/astrology/types'
import type { AnnualFortune, CareerAbility } from '../core/portalDestinyExperience'
import { astrologyGlyphs } from '../core/portalDestinyExperience'

const polar = (cx: number, cy: number, radius: number, angle: number) => {
  const radians = (angle - 90) * Math.PI / 180
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) }
}

const zodiac = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

export const ChartSystemWheel = ({ ready }: { ready: boolean }) => (
  <svg className="destiny-chart-wheel" viewBox="0 0 640 640" role="img" aria-labelledby="system-wheel-title system-wheel-desc">
    <title id="system-wheel-title">命盘体系导航环</title>
    <desc id="system-wheel-desc">用于进入八字、紫微、占星和人类图计算；不是个人命盘计算结果。</desc>
    <circle cx="320" cy="320" r="276" className="chart-wheel__outer" />
    <circle cx="320" cy="320" r="226" className="chart-wheel__ring" />
    <circle cx="320" cy="320" r="157" className="chart-wheel__ring chart-wheel__ring--inner" />
    {zodiac.map((label, index) => {
      const outer = polar(320, 320, 276, index * 30)
      const inner = polar(320, 320, 157, index * 30)
      const text = polar(320, 320, 250, index * 30 + 15)
      return <g key={label}><line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} className="chart-wheel__spoke" /><text x={text.x} y={text.y} textAnchor="middle" dominantBaseline="central" className="chart-wheel__label">{label}</text></g>
    })}
    {[0, 90, 180, 270].map((angle) => { const point = polar(320, 320, 191, angle + 45); return <circle key={angle} cx={point.x} cy={point.y} r="8" className="chart-wheel__node" /> })}
    <path d="M320 214 L362 278 L426 320 L362 362 L320 426 L278 362 L214 320 L278 278 Z" className="chart-wheel__core" />
    <circle cx="320" cy="320" r="46" className="chart-wheel__sun" />
    <text x="320" y="312" textAnchor="middle" className="chart-wheel__center">{ready ? '档案就绪' : '等待档案'}</text>
    <text x="320" y="340" textAnchor="middle" className="chart-wheel__center-note">四套体系 · 分别计算</text>
  </svg>
)

const pillarOrder = ['year', 'month', 'day', 'hour'] as const
const pillarNames = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' }

export const BaziNatalWheel = ({ chart, name }: { chart: BaZiChartData; name: string }) => {
  const gradientId = useId().replace(/:/g, '')
  return (
    <svg className="destiny-chart-wheel destiny-bazi-wheel" viewBox="0 0 640 640" role="img" aria-labelledby={`${gradientId}-title ${gradientId}-desc`}>
      <title id={`${gradientId}-title`}>{name}的八字命盘</title>
      <desc id={`${gradientId}-desc`}>程序计算的年柱、月柱、日柱、时柱、十神、藏干与十二长生。</desc>
      <defs><radialGradient id={`${gradientId}-sun`}><stop offset="0" stopColor="#fff8cf" /><stop offset=".32" stopColor="#f4bd57" /><stop offset="1" stopColor="#7b3ff2" stopOpacity=".15" /></radialGradient></defs>
      <circle cx="320" cy="320" r="278" className="chart-wheel__outer" />
      <circle cx="320" cy="320" r="224" className="chart-wheel__ring" />
      <circle cx="320" cy="320" r="146" className="chart-wheel__ring chart-wheel__ring--inner" />
      {pillarOrder.map((pillar, index) => {
        const angle = index * 90 + 45
        const radial = polar(320, 320, 218, angle)
        const lineStart = polar(320, 320, 94, angle)
        const lineEnd = polar(320, 320, 272, angle)
        const data = chart.pillars![pillar]
        const hidden = chart.hiddenStems?.byPillar[pillar].join('·') || '—'
        return <g key={pillar}>
          <line x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} className="chart-wheel__spoke" />
          <circle cx={radial.x} cy={radial.y} r="60" className="bazi-wheel__pillar-disc" />
          <text x={radial.x} y={radial.y - 34} textAnchor="middle" className="bazi-wheel__pillar-name">{pillarNames[pillar]}</text>
          <text x={radial.x} y={radial.y + 5} textAnchor="middle" className="bazi-wheel__ganzhi">{data.ganZhi}</text>
          <text x={radial.x} y={radial.y + 31} textAnchor="middle" className="bazi-wheel__detail">{chart.tenGods?.byPillar[pillar]} · {hidden}</text>
        </g>
      })}
      <circle cx="320" cy="320" r="78" fill={`url(#${gradientId}-sun)`} className="chart-wheel__sun" />
      <text x="320" y="303" textAnchor="middle" className="bazi-wheel__master-label">日主</text>
      <text x="320" y="345" textAnchor="middle" className="bazi-wheel__master">{chart.dayMaster}</text>
      <text x="320" y="373" textAnchor="middle" className="bazi-wheel__master-note">{chart.dayMasterStrength?.label}</text>
      <text x="320" y="616" textAnchor="middle" className="bazi-wheel__policy">lunar-javascript · 子初换日 · 立春换年</text>
    </svg>
  )
}

export const BaziAnnualCurve = ({ readings, selectedYear }: { readings: AnnualReading[]; selectedYear: number }) => {
  const gradientId = useId().replace(/:/g, '')
  const maximum = Math.max(1, ...readings.map((item) => item.relations.length))
  const points = readings.map((item, index) => ({
    x: 62 + index * (806 / Math.max(1, readings.length - 1)),
    y: 304 - (item.relations.length / maximum) * 176,
    item,
  }))
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  return (
    <svg className="destiny-signal-curve destiny-bazi-annual-curve" viewBox="0 0 940 400" role="img" aria-labelledby={`${gradientId}-title ${gradientId}-desc`}>
      <title id={`${gradientId}-title`}>本命与流年关系曲线</title>
      <desc id={`${gradientId}-desc`}>纵轴是程序检出的冲合刑害半合关系数量，不是吉凶或运势评分。</desc>
      <defs><linearGradient id={`${gradientId}-line`} x1="0" x2="1"><stop offset="0" stopColor="#edbd63" /><stop offset="1" stopColor="#a664ff" /></linearGradient></defs>
      {[0, .25, .5, .75, 1].map((scale) => <line key={scale} x1="54" x2="884" y1={304 - scale * 176} y2={304 - scale * 176} className="signal-curve__grid" />)}
      <path d={path} className="signal-curve__area" />
      <path d={path} className="signal-curve__line" style={{ stroke: `url(#${gradientId}-line)` }} />
      {points.map(({ x, y, item }) => <g key={item.year} className={item.year === selectedYear ? 'is-current' : undefined}>
        <circle cx={x} cy={y} r={item.year === selectedYear ? 12 : 8} className="signal-curve__point signal-curve__point--opportunity" />
        <text x={x} y="344" textAnchor="middle" className="signal-curve__date">{item.year}</text>
        <text x={x} y="368" textAnchor="middle" className="bazi-annual-curve__ganzhi">{item.ganZhi}</text>
      </g>)}
      <text x="900" y="132" className="signal-curve__axis">关系多</text><text x="900" y="309" className="signal-curve__axis">关系少</text>
    </svg>
  )
}

const signalLane: Record<DestinyTimeSignal['signalType'], number> = { opportunity: 74, action: 58, observation: 42, risk: 26 }

export const TimeSignalCurve = ({ signals }: { signals: DestinyTimeSignal[] }) => {
  const gradientId = useId().replace(/:/g, '')
  const visible = signals.slice(0, 8)
  const points = visible.map((signal, index) => ({ x: 54 + index * (820 / Math.max(1, visible.length - 1)), y: 330 - signalLane[signal.signalType] * 3, signal }))
  const path = points.length > 1 ? points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ') : ''
  return (
    <svg className="destiny-signal-curve" viewBox="0 0 940 400" role="img" aria-labelledby="signal-curve-title signal-curve-desc">
      <title id="signal-curve-title">阶段信号时间曲线</title>
      <desc id="signal-curve-desc">纵向位置代表机会、行动、观察与风险四类信号，不代表运势分数。</desc>
      <defs><linearGradient id={gradientId} x1="0" x2="1"><stop offset="0" className="signal-gradient__start" /><stop offset="1" className="signal-gradient__end" /></linearGradient></defs>
      {[74, 58, 42, 26].map((lane) => <line key={lane} x1="52" x2="884" y1={330 - lane * 3} y2={330 - lane * 3} className="signal-curve__grid" />)}
      {points.length > 1 ? <><path d={path} className="signal-curve__area" /><path d={path} className="signal-curve__line" style={{ stroke: `url(#${gradientId})` }} /></> : <line x1="52" x2="884" y1="250" y2="250" className="signal-curve__empty" />}
      {points.map((point) => <g key={point.signal.id}><circle cx={point.x} cy={point.y} r="9" className={`signal-curve__point signal-curve__point--${point.signal.signalType}`} /><text x={point.x} y="374" textAnchor="middle" className="signal-curve__date">{new Date(point.signal.startsAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}</text></g>)}
      <text x="900" y="114" className="signal-curve__axis">机会</text><text x="900" y="162" className="signal-curve__axis">行动</text><text x="900" y="210" className="signal-curve__axis">观察</text><text x="900" y="258" className="signal-curve__axis">风险</text>
      {!points.length ? <text x="468" y="238" textAnchor="middle" className="signal-curve__placeholder">完成出生档案并运行时间引擎后显示</text> : null}
    </svg>
  )
}

export interface EvidenceDimension { label: string; value: number }

export const EvidenceRadar = ({ dimensions, title = '职业议题证据雷达', description = '依据持续议题中真实记录的选项、风险、行动、实验和复盘数量绘制，不代表能力测评。' }: { dimensions: EvidenceDimension[]; title?: string; description?: string }) => {
  const maximum = Math.max(1, ...dimensions.map((item) => item.value))
  const outer = dimensions.map((_, index) => polar(300, 280, 190, index * 72)).map((point) => `${point.x},${point.y}`).join(' ')
  const data = dimensions.map((item, index) => polar(300, 280, 48 + 142 * (item.value / maximum), index * 72)).map((point) => `${point.x},${point.y}`).join(' ')
  return (
    <svg className="destiny-evidence-radar" viewBox="0 0 600 560" role="img" aria-labelledby="evidence-radar-title evidence-radar-desc">
      <title id="evidence-radar-title">{title}</title>
      <desc id="evidence-radar-desc">{description}</desc>
      {[.25, .5, .75, 1].map((scale) => <polygon key={scale} points={dimensions.map((_, index) => polar(300, 280, 190 * scale, index * 72)).map((point) => `${point.x},${point.y}`).join(' ')} className="evidence-radar__grid" />)}
      {dimensions.map((item, index) => { const edge = polar(300, 280, 190, index * 72); const label = polar(300, 280, 232, index * 72); return <g key={item.label}><line x1="300" y1="280" x2={edge.x} y2={edge.y} className="evidence-radar__axis" /><text x={label.x} y={label.y - 7} textAnchor="middle" className="evidence-radar__label">{item.label}</text><text x={label.x} y={label.y + 20} textAnchor="middle" className="evidence-radar__value">{item.value}</text></g> })}
      <polygon points={outer} className="evidence-radar__outline" />
      <polygon points={data} className="evidence-radar__data" />
      <text x="300" y="526" textAnchor="middle" className="evidence-radar__note">数字为程序计数 · 图形不表示吉凶或能力高低</text>
    </svg>
  )
}

const zodiacSigns = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼']
const aspectTone: Record<string, string> = { 合相: 'natal-aspect--gold', 六合: 'natal-aspect--blue', 刑相: 'natal-aspect--rose', 拱相: 'natal-aspect--blue', 对冲: 'natal-aspect--rose' }

export const AstrologyNatalWheel = ({ chart, name }: { chart: AstrologyCoreChart; name: string }) => {
  const id = useId().replace(/:/g, '')
  const displayLongitude = (longitude: number) => (longitude - chart.ascendant.longitude + 270 + 360) % 360
  const planetPoint = (longitude: number, radius = 174) => polar(320, 320, radius, displayLongitude(longitude))
  const ringSectorPath = (startAngle: number, endAngle: number, innerRadius: number, outerRadius: number) => {
    const outerStart = polar(320, 320, outerRadius, startAngle)
    const outerEnd = polar(320, 320, outerRadius, endAngle)
    const innerEnd = polar(320, 320, innerRadius, endAngle)
    const innerStart = polar(320, 320, innerRadius, startAngle)
    return `M ${outerStart.x} ${outerStart.y} A ${outerRadius} ${outerRadius} 0 0 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerRadius} ${innerRadius} 0 0 0 ${innerStart.x} ${innerStart.y} Z`
  }
  const primaryAspects = chart.aspects
    .filter((aspect) => ['合相', '六合', '刑相', '拱相', '对冲'].includes(aspect.kind))
    .sort((left, right) => left.orb - right.orb)
    .slice(0, 10)
  const placedPlanets: Array<{ planet: (typeof chart.planets)[number]; lane: number }> = []
  const angularDistance = (left: number, right: number) => {
    const difference = Math.abs(left - right) % 360
    return Math.min(difference, 360 - difference)
  }
  ;[...chart.planets]
    .sort((left, right) => left.longitude - right.longitude)
    .forEach((planet) => {
      const occupiedLanes = new Set(
        placedPlanets
          .filter((placed) => angularDistance(placed.planet.longitude, planet.longitude) < 14)
          .map((placed) => placed.lane),
      )
      const lane = [0, 1, 2].find((candidate) => !occupiedLanes.has(candidate)) ?? 2
      placedPlanets.push({ planet, lane })
    })
  const planetPlacements = Object.fromEntries(
    placedPlanets.map(({ planet, lane }) => [
      planet.body,
      { planet, point: planetPoint(planet.longitude, 154 + lane * 20) },
    ]),
  )
  const tickMarks = Array.from({ length: 144 }, (_, index) => {
    const major = index % 12 === 0
    const medium = index % 6 === 0
    const start = polar(320, 320, major ? 274 : medium ? 280 : 286, index * 2.5)
    const end = polar(320, 320, 292, index * 2.5)
    return { index, major, medium, start, end }
  })
  const starPoints = [
    [116, 204], [154, 430], [205, 117], [243, 474], [278, 81], [366, 93],
    [414, 132], [486, 208], [504, 354], [448, 456], [375, 508], [190, 358],
  ]
  return (
    <svg className="portal-natal-wheel" viewBox="0 0 640 640" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>{name}的西洋占星本命盘</title>
      <desc id={`${id}-desc`}>按出生时间、地点和当地平太阳时换算出的黄道十二宫、行星、主要相位、上升与天顶。</desc>
      <defs>
        <radialGradient id={`${id}-core`}><stop offset="0" stopColor="var(--color-accent-ink)" /><stop offset=".18" stopColor="var(--color-gold-flare)" /><stop offset=".5" stopColor="var(--color-oracle)" stopOpacity=".45" /><stop offset="1" stopColor="var(--color-paper)" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-field`}><stop offset="0" stopColor="var(--color-oracle)" stopOpacity=".12" /><stop offset=".72" stopColor="var(--color-paper-2)" stopOpacity=".28" /><stop offset="1" stopColor="var(--color-paper)" stopOpacity=".08" /></radialGradient>
        <linearGradient id={`${id}-gold-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--natal-gold-deep)" /><stop offset=".46" stopColor="var(--natal-gold-champagne)" /><stop offset=".56" stopColor="var(--natal-gold-white)" /><stop offset="1" stopColor="var(--natal-gold-mid)" /></linearGradient>
        <pattern id={`${id}-stardust`} width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r=".7" fill="var(--natal-gold-champagne)" opacity=".34" /><circle cx="15" cy="13" r=".45" fill="var(--color-ink)" opacity=".42" /></pattern>
        <filter id={`${id}-glow`}><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id={`${id}-gold-glow`} x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="2.2" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <circle cx="320" cy="320" r="310" className="portal-natal__aura" />
      <circle cx="320" cy="320" r="302" className="portal-natal__halo" />
      <circle cx="320" cy="320" r="296" className="portal-natal__crown" />
      <circle cx="320" cy="320" r="292" className="portal-natal__outer" stroke={`url(#${id}-gold-ring)`} />
      <circle cx="320" cy="320" r="288" fill={`url(#${id}-field)`} className="portal-natal__field" />
      <circle cx="320" cy="320" r="286" fill={`url(#${id}-stardust)`} className="portal-natal__stardust" />
      {zodiacSigns.map((sign, index) => {
        const startAngle = displayLongitude(index * 30)
        return <path key={`${sign}-sector`} d={ringSectorPath(startAngle, startAngle + 30, 247, 286)} className={`portal-natal__sector portal-natal__sector--${index % 2 ? 'odd' : 'even'}`} />
      })}
      {tickMarks.map(({ index, major, medium, start, end }) => <line key={index} x1={start.x} y1={start.y} x2={end.x} y2={end.y} className={`portal-natal__tick${major ? ' portal-natal__tick--major' : medium ? ' portal-natal__tick--medium' : ''}`} />)}
      <circle cx="320" cy="320" r="265" className="portal-natal__ring portal-natal__ring--zodiac" />
      <circle cx="320" cy="320" r="247" className="portal-natal__ring" />
      <circle cx="320" cy="320" r="221" className="portal-natal__ring portal-natal__ring--fine" />
      <circle cx="320" cy="320" r="198" className="portal-natal__ring portal-natal__ring--inner" />
      <circle cx="320" cy="320" r="182" className="portal-natal__ring portal-natal__ring--orbit" />
      <circle cx="320" cy="320" r="157" className="portal-natal__ring portal-natal__ring--fine portal-natal__ring--dashed" />
      <circle cx="320" cy="320" r="136" className="portal-natal__ring portal-natal__ring--orbit" />
      <circle cx="320" cy="320" r="104" className="portal-natal__core-ring" />
      {starPoints.map(([x, y], index) => <circle key={`${x}-${y}`} cx={x} cy={y} r={index % 3 === 0 ? 2.4 : 1.35} className="portal-natal__dust" />)}
      {zodiacSigns.map((sign, index) => {
        const signAngle = displayLongitude(index * 30)
        const start = polar(320, 320, 198, signAngle)
        const end = polar(320, 320, 292, signAngle)
        const label = polar(320, 320, 270, signAngle + 15)
        const jewel = polar(320, 320, 247, signAngle)
        return <g key={sign}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="portal-natal__sign-line" /><rect x={jewel.x - 2.4} y={jewel.y - 2.4} width="4.8" height="4.8" className="portal-natal__sign-jewel" transform={`rotate(${signAngle + 45} ${jewel.x} ${jewel.y})`} /><text x={label.x} y={label.y - 7} textAnchor="middle" className="portal-natal__sign-name">{sign}</text><text x={label.x} y={label.y + 18} textAnchor="middle" className="portal-natal__sign-glyph">{astrologyGlyphs.signs[sign]}</text></g>
      })}
      {chart.houses.map((house) => {
        const houseAngle = displayLongitude(house.startLongitude)
        const start = polar(320, 320, 116, houseAngle)
        const end = polar(320, 320, 247, houseAngle)
        const label = polar(320, 320, 220, houseAngle + 15)
        return <g key={house.house}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="portal-natal__house-line" /><text x={label.x} y={label.y} textAnchor="middle" className="portal-natal__house-number">{house.house}</text></g>
      })}
      {primaryAspects.map((aspect) => {
        const left = planetPlacements[aspect.leftBody]
        const right = planetPlacements[aspect.rightBody]
        if (!left || !right) return null
        return <g key={`${aspect.leftBody}-${aspect.rightBody}`}><line x1={left.point.x} y1={left.point.y} x2={right.point.x} y2={right.point.y} className={`portal-natal__aspect portal-natal__aspect--haze ${aspectTone[aspect.kind] || ''}`} /><line x1={left.point.x} y1={left.point.y} x2={right.point.x} y2={right.point.y} className={`portal-natal__aspect ${aspectTone[aspect.kind] || ''}`} /></g>
      })}
      {placedPlanets.map(({ planet, lane }, index) => {
        const point = planetPlacements[planet.body]?.point ?? planetPoint(planet.longitude, 154 + lane * 20)
        const guideStart = planetPoint(planet.longitude, 112)
        return <g key={planet.body} className={`portal-natal__planet portal-natal__planet--tone-${index % 5}`}><title>{planet.label} · 黄经 {planet.longitude.toFixed(1)}°</title><line x1={guideStart.x} y1={guideStart.y} x2={point.x} y2={point.y} className="portal-natal__planet-guide" /><ellipse cx={point.x} cy={point.y} rx="11" ry="11" className="portal-natal__planet-halo" /><circle cx={point.x} cy={point.y} r="3.2" filter={`url(#${id}-glow)`} /><rect x={point.x - 11} y={point.y - 11} width="22" height="22" className="portal-natal__planet-hit" /><text x={point.x} y={point.y + 6} textAnchor="middle" filter={`url(#${id}-glow)`}>{astrologyGlyphs.planets[planet.body]}</text></g>
      })}
      <circle cx="320" cy="320" r="88" fill={`url(#${id}-core)`} />
      <circle cx="320" cy="320" r="78" className="portal-natal__core-orbit" />
      <path d="M320 248 L338 296 L392 320 L338 344 L320 392 L302 344 L248 320 L302 296 Z" className="portal-natal__star portal-natal__star--outer" />
      <path d="M320 270 L335 305 L370 320 L335 335 L320 370 L305 335 L270 320 L305 305 Z" className="portal-natal__star portal-natal__star--inner" />
      <path d="M320 256 L330 300 L384 280 L340 310 L384 360 L332 340 L320 384 L308 340 L256 360 L300 310 L256 280 L310 300 Z" className="portal-natal__star portal-natal__star--filigree" />
      <path d="M320 278 L349 291 L362 320 L349 349 L320 362 L291 349 L278 320 L291 291 Z" className="portal-natal__rosette" />
      <circle cx="320" cy="320" r="10" className="portal-natal__sun-core" filter={`url(#${id}-gold-glow)`} />
      {[[270, 'ASC'], [0, 'MC'], [90, 'DSC'], [180, 'IC']].map(([angle, label]) => { const from = polar(320, 320, 104, Number(angle)); const to = polar(320, 320, 294, Number(angle)); const textPoint = polar(320, 320, 310, Number(angle)); return <g key={String(label)}><line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="portal-natal__axis-line" /><text x={textPoint.x} y={textPoint.y + 5} textAnchor="middle" className="portal-natal__axis-label">{label}</text></g> })}
    </svg>
  )
}

export const FortuneTrendCurve = ({ readings, selectedYear }: { readings: AnnualFortune[]; selectedYear: number }) => {
  const id = useId().replace(/:/g, '')
  const points = readings.map((item, index) => ({ x: 62 + index * (816 / Math.max(1, readings.length - 1)), y: 320 - (item.overall - 35) / 60 * 220, item }))
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  const area = `${line} L ${points.at(-1)?.x || 62} 330 L 62 330 Z`
  return <svg className="portal-fortune-curve" viewBox="0 0 940 410" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
    <title id={`${id}-title`}>流年综合规则指数曲线</title><desc id={`${id}-desc`}>根据同一出生档案的八字十神和流年地支作用生成的娱乐性规则指数，不是事件概率。</desc>
    <defs><linearGradient id={`${id}-line`} x1="0" x2="1"><stop offset="0" stopColor="#f3c56f" /><stop offset=".58" stopColor="#f0b35e" /><stop offset="1" stopColor="#b765ff" /></linearGradient><linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9b95d" stopOpacity=".34" /><stop offset="1" stopColor="#8b52ff" stopOpacity=".02" /></linearGradient></defs>
    {[40, 55, 70, 85].map((score) => { const y = 320 - (score - 35) / 60 * 220; return <g key={score}><line x1="50" x2="884" y1={y} y2={y} className="portal-fortune-curve__grid" /><text x="902" y={y + 5} className="portal-fortune-curve__axis">{score}</text></g> })}
    <path d={area} fill={`url(#${id}-area)`} /><path d={line} fill="none" stroke={`url(#${id}-line)`} className="portal-fortune-curve__line" />
    {points.map(({ x, y, item }) => <g key={item.year} className={item.year === selectedYear ? 'is-selected' : ''}><circle cx={x} cy={y} r={item.year === selectedYear ? 11 : 7} className="portal-fortune-curve__point" /><text x={x} y="364" textAnchor="middle" className="portal-fortune-curve__year">{item.year}</text><text x={x} y="388" textAnchor="middle" className="portal-fortune-curve__ganzhi">{item.ganZhi}</text></g>)}
  </svg>
}

export const CareerAbilityRadar = ({ abilities }: { abilities: CareerAbility[] }) => {
  const count = abilities.length
  const outer = abilities.map((_, index) => polar(310, 270, 188, index * (360 / count))).map((point) => `${point.x},${point.y}`).join(' ')
  const data = abilities.map((item, index) => polar(310, 270, 188 * item.score / 100, index * (360 / count))).map((point) => `${point.x},${point.y}`).join(' ')
  return <svg className="portal-career-radar" viewBox="0 0 620 555" role="img" aria-label="职业能力雷达图">
    {[.25, .5, .75, 1].map((scale) => <polygon key={scale} points={abilities.map((_, index) => polar(310, 270, 188 * scale, index * (360 / count))).map((point) => `${point.x},${point.y}`).join(' ')} className="portal-career-radar__grid" />)}
    {abilities.map((item, index) => { const edge = polar(310, 270, 188, index * (360 / count)); const label = polar(310, 270, 232, index * (360 / count)); return <g key={item.key}><line x1="310" y1="270" x2={edge.x} y2={edge.y} className="portal-career-radar__axis" /><circle cx={polar(310, 270, 188 * item.score / 100, index * (360 / count)).x} cy={polar(310, 270, 188 * item.score / 100, index * (360 / count)).y} r="7" className="portal-career-radar__point" /><text x={label.x} y={label.y - 5} textAnchor="middle" className="portal-career-radar__label">{item.label}</text><text x={label.x} y={label.y + 22} textAnchor="middle" className="portal-career-radar__value">{item.score}</text></g> })}
    <polygon points={outer} className="portal-career-radar__outline" /><polygon points={data} className="portal-career-radar__data" />
  </svg>
}
