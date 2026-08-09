import { Solar } from 'lunar-javascript'
import { getNaYin } from '../bazi/engine/naYin'
import { ZIWEI_POLICY } from './policy'
import type { ZiweiCoreChart, ZiweiInput } from './types'
import { resolvePreciseBirthMoment } from '../../time/preciseBirthMoment'
import { compareTimePolicies } from '../../time/timePolicyComparison'

const STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'] as const
const PALACE_BRANCHES = ['寅','卯','辰','巳','午','未','申','酉','戌','亥','子','丑'] as const
const HOUR_BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'] as const
const PALACE_NAMES = ['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','交友','官禄','田宅','福德','父母'] as const
const TIGER_START_STEM: Record<string, number> = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }
const BUREAU_BY_ELEMENT = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 } as const
const mod12 = (value: number) => ((value % 12) + 12) % 12
const buildMainStarCandidates = (lunarDay: number, bureau: 2 | 3 | 4 | 5 | 6) => {
  const quotient = Math.ceil(lunarDay / bureau); const adjustment = quotient * bureau - lunarDay
  const ziwei = mod12((quotient - 1) + (adjustment % 2 === 0 ? adjustment : -adjustment)); const tianfu = mod12(12 - ziwei)
  const placements: Array<[string, number]> = [['紫微',ziwei],['天机',ziwei-1],['太阳',ziwei-3],['武曲',ziwei-4],['天同',ziwei-5],['廉贞',ziwei-8],['天府',tianfu],['太阴',tianfu+1],['贪狼',tianfu+2],['巨门',tianfu+3],['天相',tianfu+4],['天梁',tianfu+5],['七杀',tianfu+6],['破军',tianfu+10]]
  const byPalace = new Map<number, string[]>(); for (const [star, index] of placements) byPalace.set(mod12(index), [...(byPalace.get(mod12(index)) || []), star]); return byPalace
}

type LunarReadable = { getYear(): number; getMonth(): number; getDay(): number; getYearGan(): string; getYearInGanZhi(): string }
const parseInput = (input: ZiweiInput) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.birthDate) || !/^\d{2}:\d{2}$/.test(input.birthTime)) throw new Error('出生日期或时间格式不正确')
  const [year, month, day] = input.birthDate.split('-').map(Number); const [hour, minute] = input.birthTime.split(':').map(Number)
  if (year < 1900 || year > 2100 || hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('紫微基础盘 v1 支持 1900–2100 年的有效时间')
  const check = new Date(Date.UTC(year, month - 1, day)); if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) throw new Error('出生日期不存在')
  return { year, month, day, hour, minute }
}
const hourBranchIndex = (hour: number) => Math.floor((hour + 1) / 2) % 12
const palaceStem = (yearStem: string, palaceIndex: number) => STEMS[((TIGER_START_STEM[yearStem] ?? -100) + palaceIndex) % 10]

export const calculateZiweiCoreChart = (input: ZiweiInput): ZiweiCoreChart => {
  const civil = parseInput(input); const timezone=input.timezone||'Asia/Shanghai';const leapMonthPolicy=input.leapMonthPolicy||'reject';const dayBoundaryPolicy=input.dayBoundaryPolicy||'civil-midnight'; const hasLocation=Number.isFinite(input.latitude)&&Number.isFinite(input.longitude); const moment=resolvePreciseBirthMoment({localDate:input.birthDate,localTime:input.birthTime,timezoneId:timezone,ambiguousTime:input.ambiguousTime||'reject',...(hasLocation?{location:{latitude:input.latitude!,longitude:input.longitude!,...(input.altitudeMeters!==undefined?{altitudeMeters:input.altitudeMeters}:{}),source:'user',precision:'city'}}:{})});const calendarDate=new Date(Date.UTC(civil.year,civil.month-1,civil.day+(dayBoundaryPolicy==='zi-starts-23'&&civil.hour===23?1:0)));const calendarYear=calendarDate.getUTCFullYear(),calendarMonth=calendarDate.getUTCMonth()+1,calendarDay=calendarDate.getUTCDate(); const lunar = Solar.fromYmdHms(calendarYear,calendarMonth,calendarDay,civil.hour,civil.minute,0).getLunar() as unknown as LunarReadable
  const lunarMonthRaw = lunar.getMonth(); const isLeapMonth = lunarMonthRaw < 0
  if (isLeapMonth&&leapMonthPolicy==='reject') throw new Error('当前输入落在农历闰月，请显式选择“按本月”或“按下月”流派政策后再排盘')
  const lunarMonth=Math.abs(lunarMonthRaw);const effectiveMonth=isLeapMonth&&leapMonthPolicy==='next-month'?(lunarMonth%12)+1:lunarMonth; const lunarDay = lunar.getDay(); const yearStem = lunar.getYearGan(); const hourIndex = hourBranchIndex(civil.hour)
  const monthIndex = effectiveMonth - 1; const lifeIndex = (monthIndex - hourIndex + 12) % 12; const bodyIndex = (monthIndex + hourIndex) % 12
  const namesByIndex = new Map<number, string>(); PALACE_NAMES.forEach((name, offset) => namesByIndex.set((lifeIndex - offset + 12) % 12, name))
  const provisionalPalaces = PALACE_BRANCHES.map((branch, index) => { const stem = palaceStem(yearStem, index); if (!stem) throw new Error('出生年干无法用于五虎遁宫干'); return { index, branch, stem, ganZhi: `${stem}${branch}`, name: namesByIndex.get(index) || '', isLifePalace: index === lifeIndex, isBodyPalace: index === bodyIndex } })
  const lifeGanZhi = provisionalPalaces[lifeIndex].ganZhi; const naYin = getNaYin(lifeGanZhi); const element = (['水','木','金','土','火'] as const).find((item) => naYin.includes(item)); if (!element) throw new Error('命宫纳音无法映射五行局')
  const number = BUREAU_BY_ELEMENT[element]
  const starCandidates = buildMainStarCandidates(lunarDay, number)
  const palaces = provisionalPalaces.map((palace) => ({ ...palace, mainStars: [] as [], candidateMainStars: starCandidates.get(palace.index) || [] }))
  return { id: `ziwei_${input.birthDate.replaceAll('-', '')}_${input.birthTime.replace(':', '')}`, method: 'ziwei', policy: {...ZIWEI_POLICY,timezone,leapMonth:leapMonthPolicy,dayBoundary:dayBoundaryPolicy}, input: {...input,timezone,leapMonthPolicy,dayBoundaryPolicy}, resolvedUtc:moment.resolvedUtc,utcOffsetMinutes:moment.utcOffsetMinutes,...(moment.location?{timePolicyComparison:compareTimePolicies(moment)}:{}), lunar: { year:lunar.getYear(),month:lunarMonth,effectiveMonth,day:lunarDay,isLeapMonth,yearGanZhi:lunar.getYearInGanZhi(),hourBranch:HOUR_BRANCHES[hourIndex],calendarDate:`${calendarYear.toString().padStart(4,'0')}-${calendarMonth.toString().padStart(2,'0')}-${calendarDay.toString().padStart(2,'0')}` }, lifePalace: PALACE_BRANCHES[lifeIndex], bodyPalace: PALACE_BRANCHES[bodyIndex], fiveElementBureau: { element, number, label: `${element}${['','', '二','三','四','五','六'][number]}局`, naYin }, palaces, boundaries: ['十四主星排布已经形成确定性候选矩阵，辅煞星尚未发布；候选在黄金盘通过前不能进入 AI 报告。','若提供经纬度，会并列计算平太阳时与真太阳时并提示时辰/日期差异，但不会自动替换本盘。','闰月与子初换日均由用户显式选择流派政策并写入计算轨迹；不使用 LLM 计算命盘。'] }
}
