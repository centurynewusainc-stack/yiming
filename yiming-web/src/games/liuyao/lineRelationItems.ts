import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 与 reportTemplate / 知识选题对齐：relation 须为非空实质 string */
export const hasValidLineRelationItems = (items: unknown): boolean =>
  Array.isArray(items) &&
  items.some((item) => isRecord(item) && Boolean(readSubstantialChartString(item.relation)))

/** 取首条有效 relation 标签（空白/仅标点壳跳过） */
export const firstLineRelationLabel = (items: unknown): string | null => {
  if (!Array.isArray(items)) return null
  for (const item of items) {
    if (!isRecord(item)) continue
    const label = readSubstantialChartString(item.relation)
    if (label) return label
  }
  return null
}
