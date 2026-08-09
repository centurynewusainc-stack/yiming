import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { candidatesFor, sanitizeBirthProfile } = require('./preciseBirthProfile');

describe('precise birth profile validation', () => {
  const profile = {
    gender: 'female', birthDate: '2000-01-01', birthTime: '12:00', birthPlace: '北京',
    preciseBirth: { localDate: '2000-01-01', localTime: '12:00', timePrecision: 'exact', location: { name: '北京', latitude: 39.9042, longitude: 116.4074, source: 'user', precision: 'city' }, timezoneId: 'Asia/Shanghai', resolvedUtc: '2000-01-01T04:00:00.000Z', utcOffsetMinutes: 480, clockPolicy: 'civil', tzdbVersion: 'runtime-icu', conversionTrace: ['client value is not trusted'] },
  };
  it('revalidates UTC and rebuilds conversion trace', () => { const result = sanitizeBirthProfile(profile); expect(result.preciseBirth.resolvedUtc).toBe('2000-01-01T04:00:00.000Z'); expect(result.preciseBirth.conversionTrace).not.toContain('client value is not trusted'); });
  it('rejects forged UTC and invalid coordinates', () => { expect(() => sanitizeBirthProfile({ ...profile, preciseBirth: { ...profile.preciseBirth, resolvedUtc: '2000-01-01T05:00:00.000Z' } })).toThrow(/不一致/); expect(() => sanitizeBirthProfile({ ...profile, preciseBirth: { ...profile.preciseBirth, location: { ...profile.preciseBirth.location, latitude: 100 } } })).toThrow(/纬度/); });
  it('detects DST gaps and overlaps', () => { expect(candidatesFor('2024-03-10', '02:30', 'America/New_York')).toHaveLength(0); expect(candidatesFor('2024-11-03', '01:30', 'America/New_York')).toHaveLength(2); });
});
