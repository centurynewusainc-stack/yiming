import { describe, expect, it } from 'vitest'
import {
  GANZHI_CYCLE,
  getDayGanZhi,
  getFourPillarsGanZhi,
  getHourGanZhi,
  getMonthGanZhi,
  getTimeRangeByHour,
  getTimeSlotByHour,
  getWuxing,
  getYearGanZhi,
  getZodiacAnimal,
  isValidDate,
} from './ganzhiUtils'

describe('干支兼容契约', () => {
  it('保持立春、节月和时辰边界', () => {
    expect(getYearGanZhi(new Date(1984, 1, 3, 12))).toBe('癸亥')
    expect(getYearGanZhi(new Date(1984, 1, 4, 12))).toBe('甲子')
    expect(getMonthGanZhi(new Date(1984, 2, 5, 12))).toBe('丙寅')
    expect(getMonthGanZhi(new Date(1984, 2, 6, 12))).toBe('丁卯')
    expect(getTimeRangeByHour(23)).toBe('23:00-01:00 (子时)')
    expect(getTimeSlotByHour(24).name).toBe('子时')
  })

  it('保持日柱、时柱、五行和生肖输出', () => {
    const date = new Date(2000, 0, 1, 0)
    expect(getDayGanZhi(date)).toBe('戊午')
    expect(getHourGanZhi(date)).toBe('壬子')
    expect(getFourPillarsGanZhi(date)).toEqual({ year: '己卯', month: '丁丑', day: '戊午', hour: '壬子' })
    expect(getWuxing(' 甲 ')).toBe('木')
    expect(getWuxing('—')).toBe('')
    expect(getZodiacAnimal(1900)).toBe('鼠')
    expect(GANZHI_CYCLE).toHaveLength(60)
    expect(isValidDate(new Date('invalid'))).toBe(false)
  })
})
