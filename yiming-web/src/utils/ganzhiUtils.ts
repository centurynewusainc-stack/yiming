export const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
export const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const

export const WUXING_MAPPING = {
  甲: '木', 乙: '木', 寅: '木', 卯: '木',
  丙: '火', 丁: '火', 巳: '火', 午: '火',
  戊: '土', 己: '土', 辰: '土', 戌: '土', 丑: '土', 未: '土',
  庚: '金', 辛: '金', 申: '金', 酉: '金',
  壬: '水', 癸: '水', 子: '水', 亥: '水',
} as const

export interface TimeSlot {
  name: string
  range: string
  hours: number[]
  zhiIndex: number
}

const slotRanges = ['23:00-01:00', '01:00-03:00', '03:00-05:00', '05:00-07:00', '07:00-09:00', '09:00-11:00', '11:00-13:00', '13:00-15:00', '15:00-17:00', '17:00-19:00', '19:00-21:00', '21:00-23:00']
export const TIME_SLOTS: TimeSlot[] = DIZHI.map((branch, zhiIndex) => ({
  name: `${branch}时`,
  range: slotRanges[zhiIndex],
  hours: zhiIndex === 0 ? [23, 0] : [zhiIndex * 2 - 1, zhiIndex * 2],
  zhiIndex,
}))

const modulo = (value: number, base: number) => ((value % base) + base) % base

export function getTimeSlotByHour(hour: number): TimeSlot {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return TIME_SLOTS[0]
  return TIME_SLOTS[hour === 23 ? 0 : Math.floor((hour + 1) / 2)]
}

export const getZhiIndexByHour = (hour: number) => getTimeSlotByHour(hour).zhiIndex
export const getTimeRangeByHour = (hour: number) => {
  const slot = getTimeSlotByHour(hour)
  return `${slot.range} (${slot.name})`
}

const cyclePair = (ganIndex: number, zhiIndex: number) => `${TIANGAN[modulo(ganIndex, 10)]}${DIZHI[modulo(zhiIndex, 12)]}`

export function getYearGanZhi(date: Date): string {
  const beforeLichun = date.getMonth() < 1 || (date.getMonth() === 1 && date.getDate() < 4)
  const year = date.getFullYear() - Number(beforeLichun)
  return cyclePair(year - 1984, year - 1984)
}

const jieStartDay = [0, 0, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7] as const

const resolveMonthBranch = (date: Date) => {
  const month = date.getMonth() + 1
  if (month === 1) return 1
  const branchAfterJie = month % 12
  return date.getDate() < jieStartDay[month] ? modulo(branchAfterJie - 1, 12) : branchAfterJie
}

export function getMonthGanZhi(date: Date): string {
  const branch = resolveMonthBranch(date)
  const yearStem = TIANGAN.indexOf(getYearGanZhi(date)[0] as typeof TIANGAN[number])
  const tigerMonthStem = [2, 4, 6, 8, 0][modulo(yearStem, 5)]
  return cyclePair(tigerMonthStem + modulo(branch + 10, 12), branch)
}

export function getDayGanZhi(date: Date): string {
  const reference = new Date(2000, 0, 1)
  const elapsedDays = Math.floor((date.getTime() - reference.getTime()) / 86_400_000)
  return cyclePair(4 + elapsedDays, 6 + elapsedDays)
}

export function getHourGanZhi(date: Date): string {
  const branch = getZhiIndexByHour(date.getHours())
  const dayStem = TIANGAN.indexOf(getDayGanZhi(date)[0] as typeof TIANGAN[number])
  const ratHourStem = [0, 2, 4, 6, 8][modulo(dayStem, 5)]
  return cyclePair(ratHourStem + branch, branch)
}

export interface FourPillarsGanZhi { year: string; month: string; day: string; hour: string }

export const getFourPillarsGanZhi = (date: Date): FourPillarsGanZhi => ({
  year: getYearGanZhi(date),
  month: getMonthGanZhi(date),
  day: getDayGanZhi(date),
  hour: getHourGanZhi(date),
})

export function getWuxing(ganZhi: string): string {
  const key = typeof ganZhi === 'string' ? ganZhi.trim() : ''
  if (!key || !/[^\s·・\-—–（）()【】[\]「」""'']/u.test(key)) return ''
  return WUXING_MAPPING[key as keyof typeof WUXING_MAPPING] ?? ''
}

export const getZodiacAnimal = (year: number) => ZODIAC_ANIMALS[modulo(year - 1900, 12)]

export const GANZHI_CYCLE = Array.from({ length: 60 }, (_, index) => cyclePair(index, index)) as readonly string[]

export const isValidDate = (date: Date) => date instanceof Date && Number.isFinite(date.getTime())
