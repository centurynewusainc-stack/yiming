import type { ConsultationBirthInfo, ConsultationCategory } from '../consultation/types'
import { tenGodRoleGloss } from '../consultation/categoryGloss'
import { buildBaZiChartFromBirthInfo } from '../games/bazi/engine/baziEngineAdapter'
import { tenGodBetween } from '../games/bazi/engine/tenGods'
import {
  buildBaziCycleFacts,
  calculateBaziTimeCycles,
  calculateCurrentBaziTransit,
  findBaziYearCycle,
} from '../games/bazi/time'
import type { BaZiChartData, BirthInfo, FourPillars } from '../games/bazi/types'
import type { BaziCycleFacts, BaziCurrentTimeContext } from '../games/bazi/time/types'
import { historicalFigureDemo } from './historicalFigureDemo'

export type ReadingWindow = {
  key: 'today' | 'month' | 'year'
  label: string
  ganZhi: string
  tenGod: string
  relations: BaziCycleFacts['relations']
  summary: string
  keywords: string[]
}

export type AnnualReading = {
  year: number
  ganZhi: string
  daYunGanZhi: string
  tenGod: string
  relations: BaziCycleFacts['relations']
  nominalAge: number
  summary: string
}

export type CareerDimension = {
  label: string
  value: number
  tenGods: string
  explanation: string
}

export type DestinyReading = {
  isDemo: boolean
  subjectName: string
  birthDate: string
  birthTime: string
  birthPlace: string
  timezone: string
  coordinates?: string
  chart: BaZiChartData
  current: BaziCurrentTimeContext
  annual: AnnualReading[]
  windows: ReadingWindow[]
  careerDimensions: CareerDimension[]
}

const PILLAR_LABEL: Record<BaziCycleFacts['relations'][number]['natalPillar'], string> = {
  year: '年支',
  month: '月支',
  day: '日支',
  hour: '时支',
}

const relationText = (facts: BaziCycleFacts): string => {
  if (!facts.relations.length) return '与本命四支未检出六冲、六合、六害、相刑或半合'
  return facts.relations
    .map((item) => `${item.transitBranch}与${PILLAR_LABEL[item.natalPillar]}${item.natalBranch}${item.kind}`)
    .join('、')
}

const windowSummary = (facts: BaziCycleFacts, category: ConsultationCategory = 'fortune') =>
  `${facts.ganZhi}以${facts.stemTenGod}作用于日主，${tenGodRoleGloss(facts.stemTenGod, category)}；${relationText(facts)}。`

const splitCivil = (date: string, time: string) => {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return { year, month, day, hour, minute }
}

const completeProfile = (profile: ConsultationBirthInfo | null): profile is Required<Pick<ConsultationBirthInfo, 'birthDate' | 'birthTime' | 'gender'>> & ConsultationBirthInfo =>
  Boolean(profile?.birthDate && profile.birthTime && profile.gender && profile.gender !== 'other')

const toBirthInfo = (profile: ConsultationBirthInfo | null): { birth: BirthInfo; isDemo: boolean } => {
  if (completeProfile(profile)) {
    const civil = splitCivil(profile.birthDate, profile.birthTime)
    return {
      isDemo: false,
      birth: {
        name: '我的命盘',
        gender: profile.gender === 'female' ? '女' : '男',
        birthDate: new Date(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute),
        isLunar: false,
        birthTime: civil.hour,
        ...(profile.preciseBirth ? { preciseBirth: profile.preciseBirth } : {}),
      },
    }
  }

  const civil = splitCivil(historicalFigureDemo.birthDateIso, '11:30')
  return {
    isDemo: true,
    birth: {
      name: historicalFigureDemo.name,
      gender: '男',
      birthDate: new Date(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute),
      isLunar: false,
      birthTime: civil.hour,
    },
  }
}

const currentContext = (birth: BirthInfo, chart: BaZiChartData, now: Date): { current: BaziCurrentTimeContext; cycles: ReturnType<typeof calculateBaziTimeCycles> } => {
  const civil = chart.calendar!
  // 20 步大运用于历史人物长跨度算法演示；普通用户仍会落在相同排运规则内。
  const cycles = calculateBaziTimeCycles(civil, birth.gender, 20, true)
  const transit = calculateCurrentBaziTransit(now)
  const cycle = findBaziYearCycle(cycles, transit.civil.year)
  if (!cycle) throw new Error(`未找到 ${transit.civil.year} 年对应的大运与流年`)
  const current: BaziCurrentTimeContext = {
    year: transit.civil.year,
    transit,
    daYun: cycle.daYun,
    liuNian: cycle.liuNian,
    daYunFacts: buildBaziCycleFacts(chart.fourPillars, cycle.daYun.ganZhi),
    liuNianFacts: buildBaziCycleFacts(chart.fourPillars, cycle.liuNian.ganZhi),
    policyVersion: cycles.policy.version,
  }
  return { current, cycles }
}

const buildAnnual = (fourPillars: FourPillars, cycles: ReturnType<typeof calculateBaziTimeCycles>, currentYear: number): AnnualReading[] =>
  Array.from({ length: 7 }, (_, index) => currentYear - 3 + index).flatMap((year) => {
    const cycle = findBaziYearCycle(cycles, year)
    if (!cycle) return []
    const facts = buildBaziCycleFacts(fourPillars, cycle.liuNian.ganZhi)
    return [{
      year,
      ganZhi: cycle.liuNian.ganZhi,
      daYunGanZhi: cycle.daYun.ganZhi,
      tenGod: facts.stemTenGod,
      relations: facts.relations,
      nominalAge: cycle.liuNian.nominalAge,
      summary: windowSummary(facts),
    }]
  })

const careerDimensions = (chart: BaZiChartData): CareerDimension[] => {
  const dayMaster = chart.dayMaster!
  const visible = Object.values(chart.fourPillars).map((pillar) => pillar.stem)
  const hidden = chart.hiddenStems ? Object.values(chart.hiddenStems.byPillar).flat() : []
  const tenGods = [...visible, ...hidden].map((stem) => tenGodBetween(dayMaster, stem))
  const groups = [
    { label: '创造输出', gods: ['食神', '伤官'], explanation: '输出表达、创意发挥与对外交付' },
    { label: '规则责任', gods: ['正官', '七杀'], explanation: '岗位规则、责任承担与外部压力' },
    { label: '学习支持', gods: ['正印', '偏印'], explanation: '学习吸收、方法依靠与支持系统' },
    { label: '资源经营', gods: ['正财', '偏财'], explanation: '资源配置、现实回报与交换边界' },
    { label: '同行协作', gods: ['比肩', '劫财'], explanation: '同类协作、竞争与资源分摊' },
  ] as const
  return groups.map((group) => ({
    label: group.label,
    value: tenGods.filter((item) => (group.gods as readonly string[]).includes(item)).length,
    tenGods: group.gods.join(' / '),
    explanation: group.explanation,
  }))
}

export const buildDestinyReading = (profile: ConsultationBirthInfo | null, now = new Date()): DestinyReading => {
  const { birth, isDemo } = toBirthInfo(profile)
  const chart = buildBaZiChartFromBirthInfo(birth)
  const { current, cycles } = currentContext(birth, chart, now)
  chart.timeCycles = cycles
  chart.currentTime = current
  const yearFacts = current.liuNianFacts
  const monthFacts = buildBaziCycleFacts(chart.fourPillars, current.transit.monthGanZhi)
  const dayFacts = buildBaziCycleFacts(chart.fourPillars, current.transit.dayGanZhi)
  const windows: ReadingWindow[] = [
    { key: 'today', label: '今日', ganZhi: dayFacts.ganZhi, tenGod: dayFacts.stemTenGod, relations: dayFacts.relations, summary: windowSummary(dayFacts), keywords: [dayFacts.stemTenGod, ...new Set(dayFacts.relations.map((item) => item.kind))].slice(0, 3) },
    { key: 'month', label: '本月', ganZhi: monthFacts.ganZhi, tenGod: monthFacts.stemTenGod, relations: monthFacts.relations, summary: windowSummary(monthFacts), keywords: [monthFacts.stemTenGod, ...new Set(monthFacts.relations.map((item) => item.kind))].slice(0, 3) },
    { key: 'year', label: '本年', ganZhi: yearFacts.ganZhi, tenGod: yearFacts.stemTenGod, relations: yearFacts.relations, summary: windowSummary(yearFacts), keywords: [yearFacts.stemTenGod, ...new Set(yearFacts.relations.map((item) => item.kind))].slice(0, 3) },
  ]

  return {
    isDemo,
    subjectName: isDemo ? historicalFigureDemo.name : '我的出生档案',
    birthDate: isDemo ? historicalFigureDemo.birthDateIso : profile!.birthDate!,
    birthTime: isDemo ? historicalFigureDemo.birthTimeShort : profile!.birthTime!,
    birthPlace: isDemo ? historicalFigureDemo.birthPlaceShort : profile!.birthPlace || '未填写',
    timezone: isDemo ? historicalFigureDemo.timezone : profile!.preciseBirth?.timezoneId || '未填写',
    ...(isDemo ? { coordinates: historicalFigureDemo.coordinates } : profile!.preciseBirth?.location ? { coordinates: `${profile!.preciseBirth.location.latitude.toFixed(4)}°, ${profile!.preciseBirth.location.longitude.toFixed(4)}°` } : {}),
    chart,
    current,
    annual: buildAnnual(chart.fourPillars, cycles, current.year),
    windows,
    careerDimensions: careerDimensions(chart),
  }
}

export const formatCycleRelations = relationText
export const describeCycleForCategory = (facts: BaziCycleFacts, category: ConsultationCategory) => windowSummary(facts, category)
