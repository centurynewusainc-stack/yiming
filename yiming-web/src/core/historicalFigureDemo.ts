import { calculateBaziPillars } from '../games/bazi/engine/baziEngineAdapter'

const astroSource = 'https://www.astro.com/astro-databank/Einstein%2C_Albert'
const nobelBiography = 'https://www.nobelprize.org/prizes/physics/1921/einstein/biographical/'
const nobelQuestions = 'https://www.nobelprize.org/prizes/physics/1921/einstein/questions-and-answers/'
const einsteinTimeline = 'https://einstein-website.de/en/timeline/'

export const historicalFigureDemo = {
  name: '阿尔伯特·爱因斯坦',
  shortName: '爱因斯坦',
  identity: '理论物理学家 · 1921 年诺贝尔物理学奖获得者',
  birthDate: '1879 年 3 月 14 日',
  birthDateIso: '1879-03-14',
  birthTime: '11:30（乌尔姆当地平太阳时 LMT）',
  birthTimeShort: '11:30 LMT',
  birthPlace: '德意志帝国符腾堡王国乌尔姆，Bahnhofstraße 20',
  birthPlaceShort: '乌尔姆，德国',
  coordinates: '北纬 48°24′ · 东经 10°00′',
  timezone: 'LMT · 东经 10°00′',
  sources: [
    { label: 'Astro-Databank 出生证记录（AA）', href: astroSource },
    { label: '爱因斯坦人物档案时间线', href: einsteinTimeline },
    { label: '诺贝尔奖人物传记', href: nobelBiography },
    { label: '诺贝尔奖人物问答', href: nobelQuestions },
  ],
  pillars: calculateBaziPillars({ year: 1879, month: 3, day: 14, hour: 11, minute: 30 }),
} as const

export const isHistoricalDemoMode = (hasUserData: boolean) => !hasUserData
