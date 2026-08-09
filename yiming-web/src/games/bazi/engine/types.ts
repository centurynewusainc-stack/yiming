export type BaziGender = '男' | '女'

export type PillarGanZhi = {
  stem: string
  branch: string
  ganZhi: string
}

export type BaziPillarsResult = {
  year: string
  month: string
  day: string
  hour: string
}

export type BaziCivilInput = {
  year: number
  month: number
  day: number
  hour: number
  minute?: number
}

export type BaziEnginePolicy = {
  timezone: 'Asia/Shanghai'
  trueSolarTime: false
  dayBoundary: 'late-zi-23'
  yearBoundary: 'lichun'
  monthBoundary: 'solar-term'
  calendar: 'solar'
  version: 'bazi-chart-v1'
}

export type BaziEngineMeta = {
  engine: 'lunar-javascript'
  policy: BaziEnginePolicy
}

export const BAZI_ENGINE_POLICY: BaziEnginePolicy = {
  timezone: 'Asia/Shanghai',
  trueSolarTime: false,
  dayBoundary: 'late-zi-23',
  yearBoundary: 'lichun',
  monthBoundary: 'solar-term',
  calendar: 'solar',
  version: 'bazi-chart-v1',
}
