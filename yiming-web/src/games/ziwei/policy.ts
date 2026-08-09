import type { ZiweiPolicy } from './types'

export const ZIWEI_POLICY: ZiweiPolicy = Object.freeze({
  version: 'ziwei-core-v3', calendarInput: 'solar', timezone: 'user-iana',
  dayBoundary: 'civil-midnight', hourBoundary: 'zi-starts-23', leapMonth: 'reject',
  trueSolarTime: false, starMatrixStatus: 'candidate-closed',
})
