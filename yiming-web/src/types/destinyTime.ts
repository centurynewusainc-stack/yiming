export type DestinyTimeWindow = 'today' | '7d' | '30d' | '90d' | 'year'

export type DestinyTimePolicy = {
  version: string
  timezone: 'Asia/Shanghai'
  trueSolarTime: false
  dayBoundary: 'late-zi-23'
  yearBoundary: 'lichun'
  monthBoundary: 'solar-term'
  ageConvention: 'nominal'
  yunSect: 1
}

export type DestinyTimeEvidence = {
  kind: 'chart' | 'knowledge' | 'life_object'
  ref: string
  version?: string
  label: string
}

export type DestinyTimeSignal = {
  id: string
  window: DestinyTimeWindow
  signalType: 'opportunity' | 'risk' | 'observation' | 'action'
  title: string
  summary: string
  startsAt: number
  endsAt: number
  evidence: DestinyTimeEvidence[]
  generatedAt: number
  policyVersion: string
  sourceHash: string
  status?: 'active' | 'dismissed' | 'invalidated'
  updatedAt?: number
}
