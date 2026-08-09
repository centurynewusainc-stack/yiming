import type { ConsultationMethod } from '../types'

export interface SpecializedReportModel {
  method: ConsultationMethod
  verdict: {
    title: string
    conclusion: string
    confidence: string
  }
  resultCard: {
    title: string
    items: Array<{ label: string; value: string }>
  } | null
  whyThisMatters: {
    title: string
    summary: string
    reasons: string[]
  } | null
  evidence: {
    title: string
    items: string[]
    explanation: string
  }
  translation: {
    title: string
    text: string
  }
  actionLinks: Array<{
    evidence: string
    plainLanguage: string
    action: string
  }>
  timing: {
    title: string
    summary: string
    reasons: string[]
    windows: Array<{ label: string; text: string }>
  }
  warnings: string[]
}

export type LiuyaoSource = {
  originalHexagram: { name: string }
  changedHexagram?: { name: string }
  movingLines: number[]
  worldYao: number
  responseYao: number
  dayBranch?: string
  dayGanZhi?: string
  monthBranch?: string
  sixRelations?: string[]
  yaoBranches?: string[]
  useGod?: {
    relation: string
    yaoPositions: number[]
    note?: string
  }
  movingRelations?: Array<{
    yaoPosition: number
    yaoBranch: string
    dayBranch: string
    relation: string
  }>
  yingQi?: {
    method: string
    primaryWindow: string
    reasons: string[]
  }
  sixSpirits?: string[]
  changedRelations?: Array<{
    yaoPosition: number
    originalBranch: string
    changedBranch: string
    relation: string
  }>
}

export type BaziSource = {
  gender: '男' | '女'
  zodiacAnimal: string
  constellation?: string
  fourPillars: {
    year: { stem: string; branch: string }
    month: { stem: string; branch: string }
    day: { stem: string; branch: string }
    hour: { stem: string; branch: string }
  }
  wuxingAnalysis: Record<string, number>
  keyPoints: string[]
  dayMaster?: string
  tenGods?: {
    byPillar: {
      year: string
      month: string
      day: string
      hour: string
    }
    summary: string[]
  }
  dayMasterStrength?: {
    label: '偏强' | '偏弱' | '趋于平衡'
    evidence: string[]
  }
  hiddenStems?: {
    byPillar: {
      year: string[]
      month: string[]
      day: string[]
      hour: string[]
    }
  }
  dayMasterRoots?: {
    dayMaster: string
    rootedPillars: Array<'year' | 'month' | 'day' | 'hour'>
    hasRoot: boolean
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
  naYin?: {
    byPillar: {
      year: string
      month: string
      day: string
      hour: string
    }
  }
}

export type QimenSource = {
  dutyChief: string
  dutyDoor: string
  xunShou?: string
  hour?: string
  zhiFuPalace?: number
  zhiShiPalace?: number
  bureauNumber?: number
  escapeType?: 'yang' | 'yin'
  usefulGod?: {
    method: string
    relationHint: string
    palacePosition: number
    direction: string
    note: string
  }
  palaces: Array<{
    position: number
    name: string
    direction: string
    earthStem: string
    heavenStem: string
    star: string
    door: string
    deity: string
    isCenter: boolean
  }>
  keyPoints: string[]
}

export type ZhougongSource = {
  dreamDescription: string
  keywords: string[]
  symbolism: string[]
  categories: Array<{
    id: string
    name: string
    description: string
    keywords: string[]
    color: string
  }>
  fortune: 'great' | 'good' | 'neutral' | 'bad' | 'terrible'
}

export type PalmistrySource = {
  lineSummary: string
  lifeLine: string
  headLine: string
  heartLine: string
  notes: string[]
}
