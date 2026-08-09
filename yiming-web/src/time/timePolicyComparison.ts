import { Body, HourAngle, Observer } from 'astronomy-engine'
import type { PreciseBirthMoment } from './preciseBirthMoment'

export type PolicyClock = {
  policy: 'civil' | 'mean-solar' | 'apparent-solar'
  localDate: string
  localTime: string
  correctionMinutesFromCivil: number
  hourBranch: string
}

export type TimePolicyComparison = {
  civil: PolicyClock
  meanSolar: PolicyClock
  apparentSolar: PolicyClock
  crossesDateBoundary: boolean
  crossesHourBranch: boolean
  uncertaintyCrossesHourBranch: boolean
  equationOfTimeMinutes: number
  boundaries: string[]
}

const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']
const round = (value: number, digits = 3) => Number(value.toFixed(digits))
const signedMinutes = (value: number) => { let result = value; while (result <= -720) result += 1440; while (result > 720) result -= 1440; return result }
const wallValue = (date: string, time: string) => Date.parse(`${date}T${time}:00.000Z`)
const clockFromWall = (policy: PolicyClock['policy'], wallMs: number, civilWallMs: number): PolicyClock => {
  const iso = new Date(wallMs).toISOString(); const hour = new Date(wallMs).getUTCHours()
  return { policy, localDate: iso.slice(0,10), localTime: iso.slice(11,16), correctionMinutesFromCivil: round((wallMs-civilWallMs)/60000), hourBranch: BRANCHES[Math.floor((hour+1)/2)%12] }
}

export const compareTimePolicies = (moment: PreciseBirthMoment): TimePolicyComparison => {
  if (!moment.location) throw new Error('比较太阳时需要已确认的经纬度')
  const instant = new Date(moment.resolvedUtc); if (Number.isNaN(instant.getTime())) throw new Error('UTC 时刻无效')
  const civilWallMs = wallValue(moment.localDate, moment.localTime)
  const meanWallMs = instant.getTime() + moment.location.longitude * 4 * 60000
  const observer = new Observer(moment.location.latitude, moment.location.longitude, moment.location.altitudeMeters || 0)
  const apparentSolarHours = (HourAngle(Body.Sun, instant, observer) + 12) % 24
  const meanDate = new Date(meanWallMs); const meanHours = meanDate.getUTCHours() + meanDate.getUTCMinutes()/60 + meanDate.getUTCSeconds()/3600
  const equationOfTimeMinutes = signedMinutes((apparentSolarHours-meanHours)*60)
  const apparentWallMs = meanWallMs + equationOfTimeMinutes*60000
  const civil = clockFromWall('civil', civilWallMs, civilWallMs); const meanSolar = clockFromWall('mean-solar', meanWallMs, civilWallMs); const apparentSolar = clockFromWall('apparent-solar', apparentWallMs, civilWallMs)
  const clocks = [civil,meanSolar,apparentSolar]; const crossesDateBoundary = new Set(clocks.map((item)=>item.localDate)).size>1; const crossesHourBranch = new Set(clocks.map((item)=>item.hourBranch)).size>1
  const uncertainty = moment.uncertaintyMinutes || 0; const before = clockFromWall('civil', civilWallMs-uncertainty*60000,civilWallMs); const after = clockFromWall('civil',civilWallMs+uncertainty*60000,civilWallMs); const uncertaintyCrossesHourBranch = uncertainty>0 && before.hourBranch!==after.hourBranch
  return { civil,meanSolar,apparentSolar,crossesDateBoundary,crossesHourBranch,uncertaintyCrossesHourBranch,equationOfTimeMinutes:round(equationOfTimeMinutes),boundaries:[
    '民用时间是用户原始记录；平太阳时和真太阳时只用于并列比较。',
    ...(crossesHourBranch?['不同时间政策跨越时辰边界，八字/紫微应保留多盘候选，不自动选定。']:[]),
    ...(crossesDateBoundary?['不同时间政策跨越日期边界，日柱、农历日期或宫位结果可能变化。']:[]),
    ...(uncertaintyCrossesHourBranch?['用户声明的时间误差范围跨越时辰边界，应显示不确定性。']:[]),
  ]}
}

