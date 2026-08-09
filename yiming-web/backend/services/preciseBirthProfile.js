const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;
const TIME_PRECISIONS = new Set(['exact', 'approximate', 'range', 'unknown']);

const partsAt = (instant, timezoneId) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezoneId, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(instant));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day), hour: Number(values.hour), minute: Number(values.minute), second: Number(values.second) };
};
const validTimezone = (timezoneId) => { try { new Intl.DateTimeFormat('en', { timeZone: timezoneId }).format(0); return true; } catch { return false; } };
const offsetAt = (instant, timezoneId) => { const value = partsAt(instant, timezoneId); return Math.round((Date.UTC(value.year, value.month - 1, value.day, value.hour, value.minute, value.second) - Math.floor(instant / 1000) * 1000) / 60000); };
const parseCivil = (date, time) => {
  if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) throw new Error('出生日期或时间格式不正确');
  const [year, month, day] = date.split('-').map(Number); const [hour, minute] = time.split(':').map(Number); const check = new Date(Date.UTC(year, month - 1, day));
  if (year < 1600 || year > 2400 || check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day || hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('出生日期或时间不存在');
  return { year, month, day, hour, minute };
};
const candidatesFor = (date, time, timezoneId) => {
  const civil = parseCivil(date, time); if (!validTimezone(timezoneId)) throw new Error('IANA 时区标识无效');
  const wall = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute); const offsets = new Set();
  for (let hours = -48; hours <= 48; hours += 6) offsets.add(offsetAt(wall + hours * 3600000, timezoneId));
  return [...offsets].map((offset) => ({ instant: wall - offset * 60000, offset })).filter(({ instant }) => { const actual = partsAt(instant, timezoneId); return actual.year === civil.year && actual.month === civil.month && actual.day === civil.day && actual.hour === civil.hour && actual.minute === civil.minute; });
};
const finiteRange = (value, min, max, label) => { if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${label}超出允许范围`); return value; };
const optionalText = (value, max, label) => { if (value === undefined || value === null || value === '') return undefined; if (typeof value !== 'string' || value.trim().length > max) throw new Error(`${label}格式不正确`); return value.trim(); };

const sanitizeBirthProfile = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('档案格式不正确');
  const gender = input.gender; if (gender !== 'male' && gender !== 'female' && gender !== 'other') throw new Error('性别格式不正确');
  const birthDate = String(input.birthDate || ''); const birthTime = String(input.birthTime || ''); parseCivil(birthDate, birthTime);
  const birthPlace = optionalText(input.birthPlace, 160, '出生地');
  const output = { gender, birthDate, birthTime, ...(birthPlace ? { birthPlace } : {}) };
  if (!input.preciseBirth) return output;
  const precise = input.preciseBirth; if (typeof precise !== 'object' || Array.isArray(precise)) throw new Error('精确出生时间格式不正确');
  if (precise.localDate !== birthDate || precise.localTime !== birthTime) throw new Error('精确时间与出生档案不一致');
  if (!TIME_PRECISIONS.has(precise.timePrecision)) throw new Error('出生时间精度格式不正确');
  if (precise.clockPolicy !== 'civil') throw new Error('档案只能保存民用时间，太阳时由政策比较器计算');
  const timezoneId = String(precise.timezoneId || '').trim(); const candidates = candidatesFor(birthDate, birthTime, timezoneId);
  if (!candidates.length) throw new Error('该民用时间在所选时区不存在');
  const resolvedInstant = Date.parse(precise.resolvedUtc); const matched = candidates.find((candidate) => candidate.instant === resolvedInstant && candidate.offset === precise.utcOffsetMinutes);
  if (!matched) throw new Error('UTC 换算结果与时区规则不一致');
  let location;
  if (precise.location !== undefined) {
    if (!precise.location || typeof precise.location !== 'object' || Array.isArray(precise.location)) throw new Error('坐标格式不正确');
    const source = precise.location.source; const precision = precise.location.precision;
    if (!['user', 'geocoder', 'imported'].includes(source) || !['exact', 'city', 'region'].includes(precision)) throw new Error('坐标来源或精度格式不正确');
    const name = optionalText(precise.location.name, 160, '地点名称');
    location = { ...(name ? { name } : {}), latitude: finiteRange(precise.location.latitude, -90, 90, '纬度'), longitude: finiteRange(precise.location.longitude, -180, 180, '经度'), ...(precise.location.altitudeMeters !== undefined ? { altitudeMeters: finiteRange(precise.location.altitudeMeters, -500, 10000, '海拔') } : {}), source, precision };
  }
  const uncertaintyMinutes = precise.uncertaintyMinutes;
  if (uncertaintyMinutes !== undefined && (!Number.isInteger(uncertaintyMinutes) || uncertaintyMinutes < 0 || uncertaintyMinutes > 1440)) throw new Error('时间误差范围格式不正确');
  output.preciseBirth = {
    localDate: birthDate, localTime: birthTime, timePrecision: precise.timePrecision,
    ...(uncertaintyMinutes !== undefined ? { uncertaintyMinutes } : {}), ...(location ? { location } : {}),
    timezoneId, resolvedUtc: new Date(resolvedInstant).toISOString(), utcOffsetMinutes: matched.offset,
    clockPolicy: 'civil', tzdbVersion: optionalText(precise.tzdbVersion, 80, '时区库版本') || 'runtime-icu',
    conversionTrace: [`保留民用时间 ${birthDate} ${birthTime}`, `使用 IANA 时区 ${timezoneId}`, `解析 UTC 偏移 ${matched.offset >= 0 ? '+' : ''}${matched.offset} 分钟`, `得到 UTC ${new Date(resolvedInstant).toISOString()}`],
  };
  return output;
};

module.exports = { candidatesFor, sanitizeBirthProfile };

