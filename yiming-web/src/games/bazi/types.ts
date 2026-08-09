import type { BaziEngineMeta, PillarGanZhi } from './engine/types'
import type { BaziCurrentTimeContext, BaziTimeCycles } from './time/types'
import type { PreciseBirthMoment } from '../../time/preciseBirthMoment'
import type { TimePolicyComparison } from '../../time/timePolicyComparison'

export interface BirthInfo {
  name: string
  gender: '男' | '女'
  birthDate: Date
  isLunar: boolean
  birthTime: number
  preciseBirth?: PreciseBirthMoment
}

export interface FourPillars {
  year: { stem: string; branch: string }
  month: { stem: string; branch: string }
  day: { stem: string; branch: string }
  hour: { stem: string; branch: string }
}

export interface BaZiChartData {
  id: string
  timestamp: number
  name: string
  gender: '男' | '女'
  birthDate: Date
  isLunar: boolean
  birthTime: number
  zodiacAnimal: string
  guardianBuddha: string
  constellation: string
  fourPillars: FourPillars
  wuxingAnalysis: {
    [key: string]: number
  }
  personalityTraits: string[]
  keyPoints: string[]
  pillars?: {
    year: PillarGanZhi
    month: PillarGanZhi
    day: PillarGanZhi
    hour: PillarGanZhi
  }
  dayMaster?: string
  tenGods?: {
    dayMaster: string
    byPillar: {
      year: string
      month: string
      day: string
      hour: string
    }
    summary: string[]
  }
  hiddenStems?: {
    byPillar: {
      year: string[]
      month: string[]
      day: string[]
      hour: string[]
    }
  }
  twelveStages?: {
    dayMaster: string
    byPillar: {
      year: string
      month: string
      day: string
      hour: string
    }
  }
  dayMasterRoots?: {
    dayMaster: string
    rootedPillars: Array<'year' | 'month' | 'day' | 'hour'>
    hasRoot: boolean
  }
  dayMasterStrength?: {
    label: '偏强' | '偏弱' | '趋于平衡'
    score: number
    method: 'heuristic-v1'
    evidence: string[]
  }
  naYin?: {
    byPillar: {
      year: string
      month: string
      day: string
      hour: string
    }
  }
  calendar?: {
    year: number
    month: number
    day: number
    hour: number
    minute: number
    timezone: string
    resolvedUtc?: string
    utcOffsetMinutes?: number
  }
  timePolicyComparison?: TimePolicyComparison
  meta?: BaziEngineMeta
  timeCycles?: BaziTimeCycles
  currentTime?: BaziCurrentTimeContext
}
