import { Solar } from 'lunar-javascript'

export interface DailyAlmanac {
  solarLabel: string
  lunarLabel: string
  ganZhiDay: string
  suitable: string[]
  avoid: string[]
  clash: string
  shaDirection: string
  jieQi: string | null
}

type AlmanacLunar = {
  getMonthInChinese: () => string
  getDayInChinese: () => string
  getDayInGanZhi: () => string
  getDayYi: () => string[]
  getDayJi: () => string[]
  getDayChongDesc: () => string
  getDaySha: () => string
  getJieQi: () => string
}

export const buildDailyAlmanac = (date = new Date()): DailyAlmanac => {
  const lunar = Solar.fromYmdHms(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
  ).getLunar() as unknown as AlmanacLunar

  const solarLabel = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(date)

  return {
    solarLabel,
    lunarLabel: `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    ganZhiDay: `${lunar.getDayInGanZhi()}日`,
    suitable: lunar.getDayYi().slice(0, 4),
    avoid: lunar.getDayJi().slice(0, 4),
    clash: lunar.getDayChongDesc(),
    shaDirection: lunar.getDaySha(),
    jieQi: lunar.getJieQi() || null,
  }
}
