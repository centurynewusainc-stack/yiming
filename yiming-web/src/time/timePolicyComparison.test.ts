import { describe, expect, it } from 'vitest'
import { resolvePreciseBirthMoment } from './preciseBirthMoment'
import { compareTimePolicies } from './timePolicyComparison'

describe('civil and solar time policy comparison', () => {
  it('keeps Beijing mean solar time close to UTC+8 civil time', () => { const moment=resolvePreciseBirthMoment({localDate:'2000-01-01',localTime:'12:00',timezoneId:'Asia/Shanghai',location:{latitude:39.9042,longitude:116.4074,source:'user',precision:'city'}}); const result=compareTimePolicies(moment); expect(result.meanSolar.correctionMinutesFromCivil).toBeCloseTo(-14.37,1); expect(result.equationOfTimeMinutes).toBeLessThan(0) })
  it('exposes large longitude corrections and boundary changes without replacing civil time', () => { const moment=resolvePreciseBirthMoment({localDate:'2000-01-01',localTime:'01:00',timezoneId:'Asia/Shanghai',location:{latitude:43.8256,longitude:87.6168,source:'user',precision:'city'}}); const result=compareTimePolicies(moment); expect(result.civil.localTime).toBe('01:00'); expect(result.meanSolar.correctionMinutesFromCivil).toBeLessThan(-120); expect(result.crossesDateBoundary).toBe(true); expect(result.crossesHourBranch).toBe(true) })
  it('uses declared uncertainty to flag hour boundaries', () => { const moment=resolvePreciseBirthMoment({localDate:'2000-01-01',localTime:'00:50',timezoneId:'Asia/Shanghai',uncertaintyMinutes:20,location:{latitude:31.23,longitude:121.47,source:'user',precision:'city'}}); expect(compareTimePolicies(moment).uncertaintyCrossesHourBranch).toBe(true) })
})

