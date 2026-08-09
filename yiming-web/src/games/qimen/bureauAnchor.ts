export type QimenEscapeType = 'yang' | 'yin'

/** 空壳 escapeType（非 yang/yin）不算有效阴阳遁信号 */
export const hasValidQimenEscapeType = (escapeType: unknown): escapeType is QimenEscapeType =>
  escapeType === 'yang' || escapeType === 'yin'

export const readQimenEscapeType = (escapeType: unknown): QimenEscapeType | null =>
  hasValidQimenEscapeType(escapeType) ? escapeType : null

/** 空壳 bureauNumber（非 1–9 整数）不算有效局数信号 */
export const hasValidQimenBureauNumber = (bureauNumber: unknown): boolean =>
  typeof bureauNumber === 'number' &&
  Number.isInteger(bureauNumber) &&
  bureauNumber >= 1 &&
  bureauNumber <= 9

export const readQimenBureauNumber = (bureauNumber: unknown): number | null =>
  hasValidQimenBureauNumber(bureauNumber) ? (bureauNumber as number) : null

/** 阴阳遁与局数同时具备才算有效局数程序信号 */
export const hasValidQimenBureauSignal = (input: {
  escapeType?: unknown
  bureauNumber?: unknown
}): boolean =>
  hasValidQimenEscapeType(input.escapeType) && hasValidQimenBureauNumber(input.bureauNumber)

export const readQimenBureauLabel = (input: {
  escapeType?: unknown
  bureauNumber?: unknown
}): string | null => {
  const escapeType = readQimenEscapeType(input.escapeType)
  const bureauNumber = readQimenBureauNumber(input.bureauNumber)
  if (escapeType == null || bureauNumber == null) return null
  return `${escapeType === 'yang' ? '阳' : '阴'}遁${bureauNumber}局`
}
