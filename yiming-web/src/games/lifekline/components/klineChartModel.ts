import type { KlineData } from '../logic'

export type KlineDirection = 'rising' | 'falling' | 'flat'

export type PreparedKlineData = KlineData & {
  range: [number, number]
  direction: KlineDirection
}

export const prepareKlineData = (rows: KlineData[]): PreparedKlineData[] => rows.map((row) => ({
  ...row,
  range: [Math.min(row.open, row.close), Math.max(row.open, row.close)],
  direction: row.close > row.open ? 'rising' : row.close < row.open ? 'falling' : 'flat',
}))
