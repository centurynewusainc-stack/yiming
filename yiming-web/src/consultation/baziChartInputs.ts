import type { ConsultationBirthInfo, ConsultationIntake } from './types'

/** 解析公历出生日期与时辰；非法日历日或 24:00+ 时返回 null */
export const parseBirthDateTime = (birthDate?: string, birthTime?: string): Date | null => {
  const dateMatch = birthDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (!dateMatch) {
    return null
  }

  const timeText = birthTime ?? '12:00'
  const timeMatch = timeText.match(/^(\d{2}):(\d{2})$/)

  if (!timeMatch) {
    return null
  }

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hour = Number(timeMatch[1])
  const minute = Number(timeMatch[2])

  if (hour > 23 || minute > 59) {
    return null
  }

  const date = new Date(year, month - 1, day, hour, minute)

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }

  return date
}

export const mapGenderForBaZi = (gender?: string): '男' | '女' | null => {
  if (gender === 'male') {
    return '男'
  }

  if (gender === 'female') {
    return '女'
  }

  return null
}

/** 与 createDivinationData 八字起盘门槛同源：可解析公历日 + male/female */
export const canChartBaZiBirthInfo = (birthInfo?: ConsultationBirthInfo | null): boolean =>
  Boolean(parseBirthDateTime(birthInfo?.birthDate, birthInfo?.birthTime) && mapGenderForBaZi(birthInfo?.gender))

export const hasBaziChartInputs = (intake: ConsultationIntake): boolean => canChartBaZiBirthInfo(intake.birthInfo)
