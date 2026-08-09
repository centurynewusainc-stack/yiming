import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 空壳关键词（空白/仅标点）不算有效梦象信号 */
export const readDreamKeywords = (keywords: unknown): string[] => {
  if (!Array.isArray(keywords)) return []
  return keywords
    .map((item) => readSubstantialChartString(item))
    .filter((item): item is string => Boolean(item))
}

/** 空壳类别名（空白/仅标点）不算有效梦境主题信号 */
export const readFirstDreamCategoryName = (categories: unknown): string | null => {
  if (!Array.isArray(categories)) return null
  for (const category of categories) {
    if (!isRecord(category)) continue
    const name = readSubstantialChartString(category.name)
    if (name) return name
  }
  return null
}

/** 空壳解梦盘（无实质关键词/主题）不算有效盘面；仅有情绪底色不足以注入知识选题 */
export const hasValidDreamChartSignal = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return false
  if (readDreamKeywords(divinationData.keywords).length > 0) return true
  if (readFirstDreamCategoryName(divinationData.categories)) return true
  return false
}
