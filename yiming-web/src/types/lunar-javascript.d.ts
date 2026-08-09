declare module 'lunar-javascript' {
  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): Solar
    getLunar(): Lunar
    toYmdHms(): string
    getYear(): number
    getMonth(): number
    getDay(): number
  }

  export class Lunar {
    getEightChar(): EightChar
    getJieQiTable(): Record<string, Solar>
    getPrevJieQi(wholeDay?: boolean): JieQi
    getNextJieQi(wholeDay?: boolean): JieQi
  }

  export class EightChar {
    setSect(sect: number): void
    getYear(): string
    getMonth(): string
    getDay(): string
    getTime(): string
  }

  export class JieQi {
    getName(): string
    getSolar(): Solar
  }
}
