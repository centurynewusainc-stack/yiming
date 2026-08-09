import { describe,expect,it } from 'vitest'
import { resolvePreciseBirthMoment } from './preciseBirthMoment'
import { calculateBirthTimeSensitivity } from './birthTimeSensitivity'

describe('birth time sensitivity contract',()=>{
  it('samples fixed minute boundaries and returns the complete bazi hour pillar',()=>{
    const moment=resolvePreciseBirthMoment({localDate:'2000-01-01',localTime:'12:00',timezoneId:'Asia/Shanghai',uncertaintyMinutes:60,timePrecision:'range'})
    const result=calculateBirthTimeSensitivity(moment,'female')
    expect(result.metadata.offsets).toEqual([-60,-30,-15,-5,0,5,15,30,60])
    expect(result.samples.every((sample)=>/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(sample.baziHourPillar))).toBe(true)
    expect(result.fields.every((field)=>['stable','critical','changed'].includes(field.level))).toBe(true)
  })
  it('marks an hour-pillar boundary inside fifteen minutes as critical',()=>{
    const moment=resolvePreciseBirthMoment({localDate:'2000-01-01',localTime:'12:55',timezoneId:'Asia/Shanghai',uncertaintyMinutes:15,timePrecision:'range'})
    const result=calculateBirthTimeSensitivity(moment,'male')
    expect(result.fields.find((field)=>field.key==='baziHourPillar')?.level).toBe('critical')
  })
})
