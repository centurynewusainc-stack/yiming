import { Solar } from 'lunar-javascript'

export type QiMenCivilInput = {
  year: number
  month: number
  day: number
  hour: number
  minute?: number
}

export type QiMenGanZhi = {
  year: string
  month: string
  day: string
  hour: string
}

/**
 * Shared civil-time pillar policy with Bazi: lunar-javascript + late-zi sect=1.
 */
export const calculateQiMenGanZhi = (input: QiMenCivilInput): QiMenGanZhi => {
  const minute = input.minute ?? 0
  const solar = Solar.fromYmdHms(input.year, input.month, input.day, input.hour, minute, 0)
  const eightChar = solar.getLunar().getEightChar()
  eightChar.setSect(1)

  return {
    year: eightChar.getYear(),
    month: eightChar.getMonth(),
    day: eightChar.getDay(),
    hour: eightChar.getTime(),
  }
}

const findPreviousSolstice = (date: Date): '夏至' | '冬至' => {
  let cursor = Solar.fromYmdHms(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    0,
  ).getLunar()

  for (let i = 0; i < 24; i += 1) {
    const prev = cursor.getPrevJieQi(true)
    const name = prev.getName() as string
    if (name === '夏至' || name === '冬至') {
      return name
    }
    cursor = prev.getSolar().getLunar()
  }

  const month = date.getMonth() + 1
  return month >= 3 && month <= 8 ? '夏至' : '冬至'
}

/**
 * 冬至后阳遁，夏至后阴遁。
 */
export const determineEscapeType = (date: Date): 'yang' | 'yin' => {
  const previous = findPreviousSolstice(date)
  return previous === '冬至' ? 'yang' : 'yin'
}
