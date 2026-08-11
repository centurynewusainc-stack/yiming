import { Body } from 'astronomy-engine'
import type { ConsultationBirthInfo } from '../consultation/types'
import { calculateAstrologyCoreChart } from '../games/astrology/engine'
import type { AstrologyCoreChart } from '../games/astrology/types'
import type { BaziCycleFacts } from '../games/bazi/time/types'
import { getActiveBirthProfile } from './activeBirthProfile'
import { historicalFigureDemo } from './historicalFigureDemo'
import { buildDestinyReading, type AnnualReading, type DestinyReading } from './destinyReading'
import { publicPreview } from './publicPreview'
import { publicPreviewCase } from './publicPreviewCase'

export type FortuneDomain = 'overall' | 'career' | 'wealth' | 'relationship' | 'health'

export type FortuneScore = {
  domain: FortuneDomain
  label: string
  score: number
  level: string
  summary: string
}

export type AnnualFortune = AnnualReading & {
  scores: FortuneScore[]
  overall: number
}

export type CareerAbility = {
  key: 'creative' | 'execution' | 'analysis' | 'technical' | 'communication' | 'leadership'
  label: string
  score: number
}

export type CareerMatch = {
  title: string
  score: number
  level: string
  summary: string
  tags: string[]
}

export type NatalDomain = {
  key: 'identity' | 'wealth' | 'career' | 'relationship' | 'family' | 'health'
  title: string
  badge: string
  note: string
  meta: string
  tone: 'violet' | 'gold' | 'cyan' | 'rose' | 'green' | 'blue'
}

const signGlyph: Record<string, string> = {
  白羊: '♈︎', 金牛: '♉︎', 双子: '♊︎', 巨蟹: '♋︎', 狮子: '♌︎', 处女: '♍︎',
  天秤: '♎︎', 天蝎: '♏︎', 射手: '♐︎', 摩羯: '♑︎', 水瓶: '♒︎', 双鱼: '♓︎',
}

const planetGlyph: Record<string, string> = {
  [Body.Sun]: '☉', [Body.Moon]: '☽', [Body.Mercury]: '☿', [Body.Venus]: '♀', [Body.Mars]: '♂',
  [Body.Jupiter]: '♃', [Body.Saturn]: '♄', [Body.Uranus]: '♅', [Body.Neptune]: '♆', [Body.Pluto]: '♇',
}

export const astrologyGlyphs = { signs: signGlyph, planets: planetGlyph }

const levelFor = (score: number) => score >= 84 ? '高位' : score >= 72 ? '良好' : score >= 60 ? '平稳' : '需留意'
const clamp = (value: number) => Math.max(35, Math.min(95, Math.round(value)))

const relationWeight: Record<BaziCycleFacts['relations'][number]['kind'], number> = {
  六合: 6, 半合: 3, 六冲: -6, 六害: -4, 相刑: -5,
}

const tenGodWeights: Record<string, Record<Exclude<FortuneDomain, 'overall'>, number>> = {
  正官: { career: 8, wealth: 3, relationship: 4, health: 0 }, 七杀: { career: 5, wealth: 2, relationship: -2, health: -3 },
  正财: { career: 4, wealth: 9, relationship: 5, health: 1 }, 偏财: { career: 4, wealth: 8, relationship: 3, health: 0 },
  食神: { career: 4, wealth: 3, relationship: 5, health: 6 }, 伤官: { career: 5, wealth: 3, relationship: -1, health: -2 },
  正印: { career: 5, wealth: 1, relationship: 3, health: 7 }, 偏印: { career: 3, wealth: 0, relationship: 1, health: 4 },
  比肩: { career: 4, wealth: -2, relationship: 1, health: 3 }, 劫财: { career: 3, wealth: -5, relationship: -2, health: 1 },
}

const domainCopy: Record<Exclude<FortuneDomain, 'overall'>, { label: string; positive: string; cautious: string }> = {
  career: { label: '事业运', positive: '职责与输出较容易形成清晰抓手，适合推进可验证的工作目标。', cautious: '工作节奏需要收窄范围，优先处理职责边界和可交付结果。' },
  wealth: { label: '财运', positive: '资源交换与现实回报的结构较顺，仍应保留预算与风险边界。', cautious: '财务决策宜放慢，避免把短期情绪当成长期收益判断。' },
  relationship: { label: '感情运', positive: '互动与表达线索较多，适合通过坦诚沟通验证彼此期待。', cautious: '关系中的投射与误读风险上升，先澄清需求再做承诺。' },
  health: { label: '健康运', positive: '生活节奏较容易维持稳定，适合延续可持续的作息习惯。', cautious: '注意精力分配与恢复时间；这里只做生活节奏提醒，不作医疗判断。' },
}

const scoreAnnual = (reading: DestinyReading, annual: AnnualReading): AnnualFortune => {
  const relationTotal = annual.relations.reduce((sum, relation) => sum + relationWeight[relation.kind], 0)
  const domains = (Object.keys(domainCopy) as Array<Exclude<FortuneDomain, 'overall'>>).map((domain, index): FortuneScore => {
    const tenGod = tenGodWeights[annual.tenGod]?.[domain] ?? 0
    const yearRhythm = ((annual.year + index * 7 + reading.chart.fourPillars.day.branch.charCodeAt(0)) % 9) - 4
    const score = clamp(70 + tenGod + relationTotal * .65 + yearRhythm)
    return { domain, label: domainCopy[domain].label, score, level: levelFor(score), summary: score >= 65 ? domainCopy[domain].positive : domainCopy[domain].cautious }
  })
  const overall = clamp(domains.reduce((sum, item) => sum + item.score, 0) / domains.length)
  return { ...annual, scores: [{ domain: 'overall', label: '综合运势', score: overall, level: levelFor(overall), summary: `以${annual.tenGod}和${annual.relations.length}处本命地支作用映射的年度规则指数。` }, ...domains], overall }
}

const houseFor = (chart: AstrologyCoreChart, longitude: number) => {
  const ascStart = chart.houses[0].startLongitude
  return Math.floor((((longitude - ascStart) % 360) + 360) % 360 / 30) + 1
}

const planetsInHouse = (chart: AstrologyCoreChart, house: number) => chart.planets.filter((planet) => houseFor(chart, planet.longitude) === house)

const natalDomains = (chart: AstrologyCoreChart): NatalDomain[] => {
  const sun = `${chart.sun.sign}${chart.sun.degreeInSign.toFixed(1)}°`
  const moon = `${chart.moon.sign}${chart.moon.degreeInSign.toFixed(1)}°`
  const house = (number: number) => chart.houses[number - 1]
  const meta = (number: number) => {
    const bodies = planetsInHouse(chart, number)
    return `${number}宫 · ${house(number).sign}${signGlyph[house(number).sign]}${bodies.length ? ` · ${bodies.map((item) => item.label).join('、')}` : ' · 无行星落入'}`
  }
  return [
    { key: 'identity', title: '命宫解读', badge: '核心性格', note: `太阳${sun}、月亮${moon}、上升${chart.ascendant.sign}共同构成本命身份主轴。`, meta: `ASC ${chart.ascendant.sign}${chart.ascendant.degreeInSign.toFixed(1)}°`, tone: 'violet' },
    { key: 'wealth', title: '财富宫', badge: '资源方式', note: '第二宫用于观察资源、安全感和现实价值交换方式。', meta: meta(2), tone: 'gold' },
    { key: 'career', title: '事业宫', badge: '事业发展', note: `第十宫与天顶共同呈现公众角色、职责方向和可见成就路径。`, meta: `${meta(10)} · MC ${chart.midheaven.sign}${chart.midheaven.degreeInSign.toFixed(1)}°`, tone: 'cyan' },
    { key: 'relationship', title: '感情宫', badge: '亲密关系', note: '第七宫用于观察伴侣关系、契约模式和与他人协作的方式。', meta: meta(7), tone: 'rose' },
    { key: 'family', title: '家庭宫', badge: '家庭根基', note: '第四宫用于观察家庭背景、内在安全感与私人生活根基。', meta: meta(4), tone: 'green' },
    { key: 'health', title: '健康宫', badge: '身心节奏', note: '第六宫用于观察日常秩序与生活节奏，不用于医疗诊断。', meta: meta(6), tone: 'blue' },
  ]
}

const careerAbilities = (reading: DestinyReading, chart: AstrologyCoreChart): CareerAbility[] => {
  const counts = Object.fromEntries(reading.careerDimensions.map((item) => [item.label, item.value])) as Record<string, number>
  const houseTen = planetsInHouse(chart, 10).length
  const houseSix = planetsInHouse(chart, 6).length
  const mercury = chart.planets.find((item) => item.body === Body.Mercury)!
  const mars = chart.planets.find((item) => item.body === Body.Mars)!
  const jupiter = chart.planets.find((item) => item.body === Body.Jupiter)!
  const values: Array<[CareerAbility['key'], string, number]> = [
    ['creative', '创意能力', 60 + (counts['创造输出'] || 0) * 5 + (mercury.retrograde ? 1 : 5)],
    ['execution', '执行能力', 58 + (counts['规则责任'] || 0) * 5 + houseSix * 4 + (mars.retrograde ? 0 : 4)],
    ['analysis', '分析能力', 62 + (counts['学习支持'] || 0) * 5 + Math.round(mercury.speedDegreesPerDay * 3)],
    ['technical', '技术能力', 58 + (counts['学习支持'] || 0) * 4 + houseSix * 3],
    ['communication', '沟通能力', 60 + (counts['创造输出'] || 0) * 4 + (counts['同行协作'] || 0) * 3],
    ['leadership', '领导能力', 56 + (counts['规则责任'] || 0) * 5 + houseTen * 4 + (jupiter.retrograde ? 0 : 3)],
  ]
  return values.map(([key, label, score]) => ({ key, label, score: clamp(score) }))
}

const jobCatalog = [
  { title: '产品经理', weights: { creative: .18, execution: .16, analysis: .18, technical: .1, communication: .2, leadership: .18 }, summary: '连接用户需求、资源与交付路径，推动产品从判断走向落地。', tags: ['管理', '创新', '沟通', '分析'] },
  { title: '数据分析师', weights: { creative: .08, execution: .16, analysis: .28, technical: .25, communication: .13, leadership: .1 }, summary: '通过数据收集、处理与解释，为业务决策提供可验证的洞察。', tags: ['分析', '技术', '逻辑', '洞察'] },
  { title: 'UX 设计师', weights: { creative: .26, execution: .12, analysis: .16, technical: .08, communication: .25, leadership: .13 }, summary: '研究用户行为，把复杂需求转化为清晰、可用且有情绪价值的体验。', tags: ['创意', '设计', '沟通', '用户研究'] },
  { title: '研究顾问', weights: { creative: .12, execution: .13, analysis: .28, technical: .15, communication: .2, leadership: .12 }, summary: '把复杂信息整理为结构化判断，并用证据支持策略选择。', tags: ['研究', '分析', '表达', '策略'] },
] as const

const careerMatches = (abilities: CareerAbility[]): CareerMatch[] => {
  const byKey = Object.fromEntries(abilities.map((item) => [item.key, item.score])) as Record<CareerAbility['key'], number>
  return jobCatalog.map((job) => {
    const score = clamp(Object.entries(job.weights).reduce((sum, [key, weight]) => sum + byKey[key as CareerAbility['key']] * weight, 0) + 8)
    return { title: job.title, score, level: score >= 85 ? '高匹配' : score >= 75 ? '较高匹配' : '可探索', summary: job.summary, tags: [...job.tags] }
  }).sort((a, b) => b.score - a.score).slice(0, 3)
}

export const buildPortalDestinyExperience = (
  profile: ConsultationBirthInfo | null,
  now = new Date(),
  subjectNameOverride?: string,
) => {
  const baseReading = buildDestinyReading(profile, now)
  const reading = subjectNameOverride
    ? { ...baseReading, subjectName: subjectNameOverride }
    : baseReading
  const precise = profile?.preciseBirth
  const astrology = reading.isDemo
    ? calculateAstrologyCoreChart({
        birthDate: historicalFigureDemo.birthDateIso, birthTime: '11:30', timezone: 'LMT +00:40',
        latitude: 48.4, longitude: 10, resolvedUtcOverride: '1879-03-14T10:50:00.000Z', utcOffsetMinutesOverride: 40,
      })
    : precise?.location
      ? calculateAstrologyCoreChart({
          birthDate: precise.localDate,
          birthTime: precise.localTime,
          timezone: precise.timezoneId,
          latitude: precise.location.latitude,
          longitude: precise.location.longitude,
          altitudeMeters: precise.location.altitudeMeters,
          ambiguousTime: 'earlier',
          resolvedUtcOverride: precise.resolvedUtc,
          utcOffsetMinutesOverride: precise.utcOffsetMinutes,
        })
      : null
  const annual = reading.annual.map((item) => scoreAnnual(reading, item))
  const abilities = astrology ? careerAbilities(reading, astrology) : []
  return {
    reading,
    astrology,
    annual,
    domains: astrology ? natalDomains(astrology) : [],
    abilities,
    careerMatches: careerMatches(abilities),
  }
}

export const buildActivePortalDestinyExperience = (now = new Date()) =>
  buildPortalDestinyExperience(
    getActiveBirthProfile(),
    now,
    publicPreview.enabled ? publicPreviewCase.displayName : undefined,
  )

export const zodiacSigns = [
  { name: '白羊', glyph: '♈︎', element: '火' }, { name: '金牛', glyph: '♉︎', element: '土' }, { name: '双子', glyph: '♊︎', element: '风' },
  { name: '巨蟹', glyph: '♋︎', element: '水' }, { name: '狮子', glyph: '♌︎', element: '火' }, { name: '处女', glyph: '♍︎', element: '土' },
  { name: '天秤', glyph: '♎︎', element: '风' }, { name: '天蝎', glyph: '♏︎', element: '水' }, { name: '射手', glyph: '♐︎', element: '火' },
  { name: '摩羯', glyph: '♑︎', element: '土' }, { name: '水瓶', glyph: '♒︎', element: '风' }, { name: '双鱼', glyph: '♓︎', element: '水' },
] as const

const compatibleElements: Record<string, string[]> = { 火: ['火', '风'], 土: ['土', '水'], 风: ['风', '火'], 水: ['水', '土'] }

export const calculateZodiacCompatibility = (leftName: string, rightName: string) => {
  const left = zodiacSigns.find((item) => item.name === leftName) || zodiacSigns[0]
  const right = zodiacSigns.find((item) => item.name === rightName) || zodiacSigns[1]
  const leftIndex = zodiacSigns.indexOf(left)
  const rightIndex = zodiacSigns.indexOf(right)
  const distance = Math.min(Math.abs(leftIndex - rightIndex), 12 - Math.abs(leftIndex - rightIndex))
  const same = left.name === right.name
  const elementFit = compatibleElements[left.element].includes(right.element)
  const score = clamp(64 + (elementFit ? 18 : -3) + (same ? 6 : 0) + ([2, 4].includes(distance) ? 7 : 0) - (distance === 6 ? 5 : 0))
  const title = score >= 88 ? '天作之合' : score >= 78 ? '默契共振' : score >= 66 ? '互补成长' : '需要磨合'
  const advice = elementFit
    ? `${left.name}与${right.name}的元素互动较自然，容易在表达节奏或行动方式上找到共同语言。`
    : `${left.name}与${right.name}的元素节奏不同，吸引力与误读可能同时出现，需要主动确认彼此期待。`
  return { left, right, score, title, advice, keywords: elementFit ? ['沟通', '理解', '陪伴'] : ['边界', '耐心', '确认'] }
}
