import type { DestinyTimePolicy } from '../../../types/destinyTime'
import type { TenGodName } from '../engine/tenGods'

export type BaziLiuYue = {
  index: number
  monthLabel: string
  ganZhi: string
  xun: string
  xunKong: string
}

export type BaziLiuNian = {
  index: number
  year: number
  nominalAge: number
  ganZhi: string
  xun: string
  xunKong: string
  months: BaziLiuYue[]
}

export type BaziDaYun = {
  index: number
  ganZhi: string
  startYear: number
  endYear: number
  startNominalAge: number
  endNominalAge: number
  years: BaziLiuNian[]
}

export type BaziTimeCycles = {
  policy: DestinyTimePolicy
  forward: boolean
  startOffset: { years: number; months: number; days: number; hours: number }
  startSolar: string
  childLimit: BaziDaYun | null
  daYun: BaziDaYun[]
  generatedAt: number
}

export type BaziTransit = {
  civil: { year: number; month: number; day: number; hour: number; minute: number }
  yearGanZhi: string
  monthGanZhi: string
  dayGanZhi: string
  hourGanZhi: string
  policyVersion: string
}

export type BaziCycleRelationKind = '六冲' | '六合' | '六害' | '相刑' | '半合'

export type BaziCycleFacts = {
  ganZhi: string
  stemTenGod: TenGodName
  relations: Array<{
    natalPillar: 'year' | 'month' | 'day' | 'hour'
    natalBranch: string
    transitBranch: string
    kind: BaziCycleRelationKind
  }>
}

export type BaziCurrentTimeContext = {
  year: number
  transit: BaziTransit
  daYun: BaziDaYun
  liuNian: BaziLiuNian
  daYunFacts?: BaziCycleFacts
  liuNianFacts: BaziCycleFacts
  policyVersion: string
}
