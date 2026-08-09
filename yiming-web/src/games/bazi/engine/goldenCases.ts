/**
 * Golden four-pillar cases for deterministic Bazi v1.
 *
 * Policy: Asia/Shanghai civil clock, true solar time OFF, late-zi (23:00+) changes day pillar.
 * Expectations locked from lunar-javascript EightChar with setSect(1), cross-checked against tyme4ts
 * on shared ordinary cases and the late-zi boundary.
 */
export type GoldenPillars = {
  year: string
  month: string
  day: string
  hour: string
}

export type GoldenBaziCase = {
  id: string
  note: string
  year: number
  month: number
  day: number
  hour: number
  minute: number
  pillars: GoldenPillars
}

export const GOLDEN_BAZI_CASES: GoldenBaziCase[] = [
  {
    id: 'ordinary-2000-noon',
    note: '普通公历正午',
    year: 2000,
    month: 1,
    day: 1,
    hour: 12,
    minute: 0,
    pillars: { year: '己卯', month: '丙子', day: '戊午', hour: '戊午' },
  },
  {
    id: 'lichun-1984-before',
    note: '1984立春前，年柱仍为癸亥',
    year: 1984,
    month: 2,
    day: 3,
    hour: 12,
    minute: 0,
    pillars: { year: '癸亥', month: '乙丑', day: '丁卯', hour: '丙午' },
  },
  {
    id: 'lichun-1984-after',
    note: '1984立春后，年柱换甲子',
    year: 1984,
    month: 2,
    day: 5,
    hour: 12,
    minute: 0,
    pillars: { year: '甲子', month: '丙寅', day: '己巳', hour: '庚午' },
  },
  {
    id: 'ordinary-1990-afternoon',
    note: '普通公历下午',
    year: 1990,
    month: 5,
    day: 15,
    hour: 14,
    minute: 30,
    pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '癸未' },
  },
  {
    id: 'ordinary-1995-chen',
    note: '普通公历辰时',
    year: 1995,
    month: 8,
    day: 8,
    hour: 8,
    minute: 0,
    pillars: { year: '乙亥', month: '甲申', day: '辛未', hour: '壬辰' },
  },
  {
    id: 'ordinary-2010-si',
    note: '普通公历巳时',
    year: 2010,
    month: 10,
    day: 10,
    hour: 10,
    minute: 10,
    pillars: { year: '庚寅', month: '丙戌', day: '癸巳', hour: '丁巳' },
  },
  {
    id: 'ordinary-2020-zi-early',
    note: '早子时 00:00',
    year: 2020,
    month: 1,
    day: 25,
    hour: 0,
    minute: 0,
    pillars: { year: '己亥', month: '丁丑', day: '丁卯', hour: '庚子' },
  },
  {
    id: 'lichun-2024-before',
    note: '2024立春前（约16:27前）',
    year: 2024,
    month: 2,
    day: 4,
    hour: 10,
    minute: 0,
    pillars: { year: '癸卯', month: '乙丑', day: '戊戌', hour: '丁巳' },
  },
  {
    id: 'lichun-2024-after',
    note: '2024立春后',
    year: 2024,
    month: 2,
    day: 4,
    hour: 17,
    minute: 0,
    pillars: { year: '甲辰', month: '丙寅', day: '戊戌', hour: '辛酉' },
  },
  {
    id: 'late-zi-before-boundary',
    note: '亥时 22:30，日柱仍为戊戌',
    year: 2024,
    month: 2,
    day: 4,
    hour: 22,
    minute: 30,
    pillars: { year: '甲辰', month: '丙寅', day: '戊戌', hour: '癸亥' },
  },
  {
    id: 'late-zi-changes-day',
    note: '晚子时 23:30，日柱换己亥',
    year: 2024,
    month: 2,
    day: 4,
    hour: 23,
    minute: 30,
    pillars: { year: '甲辰', month: '丙寅', day: '己亥', hour: '甲子' },
  },
  {
    id: 'early-zi-next-calendar-day',
    note: '次日早子时，日柱保持己亥',
    year: 2024,
    month: 2,
    day: 5,
    hour: 0,
    minute: 30,
    pillars: { year: '甲辰', month: '丙寅', day: '己亥', hour: '甲子' },
  },
  {
    id: 'late-zi-2023-before',
    note: '2023-02-04 22:30 亥时，日柱仍为癸巳',
    year: 2023,
    month: 2,
    day: 4,
    hour: 22,
    minute: 30,
    pillars: { year: '癸卯', month: '甲寅', day: '癸巳', hour: '癸亥' },
  },
  {
    id: 'late-zi-2023-changes-day',
    note: '2023-02-04 23:00 晚子时换日甲午',
    year: 2023,
    month: 2,
    day: 4,
    hour: 23,
    minute: 0,
    pillars: { year: '癸卯', month: '甲寅', day: '甲午', hour: '甲子' },
  },
  {
    id: 'lichun-2012-before',
    note: '2012立春前，年柱辛卯',
    year: 2012,
    month: 2,
    day: 4,
    hour: 12,
    minute: 0,
    pillars: { year: '辛卯', month: '辛丑', day: '乙未', hour: '壬午' },
  },
  {
    id: 'lichun-2012-after',
    note: '2012立春后，年柱壬辰',
    year: 2012,
    month: 2,
    day: 5,
    hour: 12,
    minute: 0,
    pillars: { year: '壬辰', month: '壬寅', day: '丙申', hour: '甲午' },
  },
]
