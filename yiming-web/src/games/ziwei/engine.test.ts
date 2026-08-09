import { describe, expect, it } from 'vitest'
import { calculateZiweiCoreChart } from './engine'

describe('ziwei core v2', () => {
  it('keeps the civil chart while recording timezone and solar-time comparison', () => {
    const chart = calculateZiweiCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', gender: 'female', timezone: 'Asia/Shanghai', latitude: 31.2304, longitude: 121.4737 })
    expect(chart.resolvedUtc).toBe('2000-01-01T04:00:00.000Z')
    expect(chart.utcOffsetMinutes).toBe(480)
    expect(chart.palaces).toHaveLength(12)
    expect(chart.palaces.flatMap((item) => item.mainStars)).toHaveLength(0)
    expect(chart.palaces.flatMap((item) => item.candidateMainStars)).toHaveLength(14)
    expect(chart.timePolicyComparison?.civil.localTime).toBe('12:00')
    expect(chart.boundaries.join('')).toContain('不会自动替换')
  })

  it('changes UTC trace for another timezone but preserves the same entered civil chart', () => {
    const shanghai = calculateZiweiCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', gender: 'male', timezone: 'Asia/Shanghai' })
    const newYork = calculateZiweiCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', gender: 'male', timezone: 'America/New_York' })
    expect(newYork.resolvedUtc).not.toBe(shanghai.resolvedUtc)
    expect(newYork.lifePalace).toBe(shanghai.lifePalace)
    expect(newYork.lunar).toEqual(shanghai.lunar)
  })

  it('requires an explicit leap-month policy and records the selected branch',()=>{
    expect(()=>calculateZiweiCoreChart({birthDate:'2020-05-23',birthTime:'12:00',gender:'female',timezone:'Asia/Shanghai'})).toThrow(/闰月/)
    const same=calculateZiweiCoreChart({birthDate:'2020-05-23',birthTime:'12:00',gender:'female',timezone:'Asia/Shanghai',leapMonthPolicy:'same-month'})
    const next=calculateZiweiCoreChart({birthDate:'2020-05-23',birthTime:'12:00',gender:'female',timezone:'Asia/Shanghai',leapMonthPolicy:'next-month'})
    expect(same.lunar).toMatchObject({isLeapMonth:true,month:4,effectiveMonth:4})
    expect(next.lunar.effectiveMonth).toBe(5)
    expect(next.lifePalace).not.toBe(same.lifePalace)
  })

  it('makes the 23:00 date boundary an explicit reproducible policy',()=>{
    const civil=calculateZiweiCoreChart({birthDate:'2000-01-01',birthTime:'23:30',gender:'male',timezone:'Asia/Shanghai',dayBoundaryPolicy:'civil-midnight'})
    const ziStart=calculateZiweiCoreChart({birthDate:'2000-01-01',birthTime:'23:30',gender:'male',timezone:'Asia/Shanghai',dayBoundaryPolicy:'zi-starts-23'})
    expect(civil.lunar.calendarDate).toBe('2000-01-01')
    expect(ziStart.lunar.calendarDate).toBe('2000-01-02')
    expect(ziStart.policy.dayBoundary).toBe('zi-starts-23')
  })
})
