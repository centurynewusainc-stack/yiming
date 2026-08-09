import { readSubstantialChartString } from '../shared/chartString'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 本命佛未提供时禁止编造（空串/「—」不算已检出）；游戏与咨询 prompt 同源 */
export const buildBaziUnsetGuardianBuddhaHint = (divinationData: unknown): string => {
  if (!isRecord(divinationData)) {
    return '程序字段约束：本命佛未提供，禁止编造本命佛名号或相关宗教断语；占位「—」不算已检出。'
  }
  const chart = isRecord(divinationData.chartData) ? divinationData.chartData : divinationData
  if (readSubstantialChartString(chart.guardianBuddha)) return ''
  return '程序字段约束：本命佛未提供，禁止编造本命佛名号或相关宗教断语；占位「—」不算已检出。'
}

/** 解盘/报告 prompt 载荷：剥离顶层与嵌套 chartData 的空壳本命佛、空性格数组 */
export const omitBlankBaziDecorFields = <T>(data: T): T => {
  if (!isRecord(data)) return data
  const next: Record<string, unknown> = { ...data }

  if ('guardianBuddha' in next && !readSubstantialChartString(next.guardianBuddha)) {
    delete next.guardianBuddha
  }

  if (Array.isArray(next.personalityTraits)) {
    const traits = next.personalityTraits
      .map((item) => readSubstantialChartString(item))
      .filter((item): item is string => Boolean(item))
    if (traits.length === 0) delete next.personalityTraits
    else next.personalityTraits = traits
  }

  if (isRecord(next.chartData)) {
    next.chartData = omitBlankBaziDecorFields(next.chartData)
  }

  return next as T
}
