import { readSubstantialChartString } from '../shared/chartString'
import type { QiMenChartData } from './logic'

export const getBeijingWallClock = () => {
  const now = new Date()
  return new Date(now.getTime() + now.getTimezoneOffset() * 60_000 + 8 * 3_600_000)
}

export const formatDateTimeInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const buildQimenAnalysisPayload = (chart: QiMenChartData, question: string) => ({
  type: 'qimen',
  question: readSubstantialChartString(question) || '游戏解盘',
  chart,
  escapeType: chart.escapeType,
  bureauNumber: chart.bureauNumber,
  dutyChief: chart.dutyChief,
  dutyDoor: chart.dutyDoor,
  keyPoints: chart.keyPoints,
  timestamp: chart.timestamp,
})
