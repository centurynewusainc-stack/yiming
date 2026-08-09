import { getWuxing } from '../../utils/ganzhiUtils';
import { readSubstantialChartString } from '../shared/chartString';
import type { BaziTimeCycles } from '../bazi/time';

export interface KlineData {
  age: number;      // 年龄
  year: number;     // 年份
  yearGanZhi: string; // 流年干支
  daYun: string;    // 当前大运
  open: number;     // 开盘分（年初运势）
  close: number;    // 收盘分（年末运势）
  high: number;     // 最高分
  low: number;      // 最低分
  score: number;    // 综合得分
  summary: string;  // 吉凶评语
  wuxingAnalysis: string; // 五行分析
}

/** AI 评语：空白/仅标点壳视为未提供，禁止默认填「平」冒充已读 */
const readSubstantialSummary = (value: unknown): string =>
  readSubstantialChartString(value) ?? ''

const interpolateScore = (sparseMap: Map<number, Partial<KlineData>>, age: number): number => {
  const exact = sparseMap.get(age)?.score
  if (typeof exact === 'number' && Number.isFinite(exact)) return Math.max(0, Math.min(100, exact))
  const ages = [...sparseMap.keys()].filter((value) => typeof sparseMap.get(value)?.score === 'number').sort((a, b) => a - b)
  const previous = [...ages].reverse().find((value) => value < age)
  const next = ages.find((value) => value > age)
  if (previous !== undefined && next !== undefined) {
    const left = Number(sparseMap.get(previous)?.score)
    const right = Number(sparseMap.get(next)?.score)
    return left + (right - left) * ((age - previous) / (next - previous))
  }
  if (previous !== undefined) return Number(sparseMap.get(previous)?.score)
  if (next !== undefined) return Number(sparseMap.get(next)?.score)
  return 50
}

/** 大运与流年只取确定性引擎；AI 稀疏数据仅能提供解释性评分与正文。 */
export const buildKlineFromBaziTimeCycles = (
  cycles: BaziTimeCycles,
  sparseData: Partial<KlineData>[] = [],
): KlineData[] => {
  const sparseMap = new Map(sparseData.filter((item) => Number.isFinite(item.age)).map((item) => [Number(item.age), item]))
  const periods = [...(cycles.childLimit ? [cycles.childLimit] : []), ...cycles.daYun]
  const years = periods.flatMap((period) => period.years.map((year) => ({ period, year })))
    .sort((left, right) => left.year.year - right.year.year)
    .slice(0, 100)
  const result: KlineData[] = []
  for (const { period, year } of years) {
    const score = Math.round(interpolateScore(sparseMap, year.nominalAge))
    const summary = readSubstantialSummary(sparseMap.get(year.nominalAge)?.summary)
    const open = result[result.length - 1]?.close ?? score
    const gan = year.ganZhi[0]
    const zhi = year.ganZhi[1]
    result.push({
      age: year.nominalAge,
      year: year.year,
      yearGanZhi: year.ganZhi,
      daYun: period.ganZhi,
      open,
      close: score,
      high: Math.min(100, Math.max(open, score) + 2),
      low: Math.max(0, Math.min(open, score) - 2),
      score,
      summary,
      wuxingAnalysis: `流年${year.ganZhi}，天干${gan}属${getWuxing(gan)}，地支${zhi}属${getWuxing(zhi)}；大运${period.ganZhi}。${summary || '解释性评语未提供。'}`,
    })
  }
  return result
}

/** @deprecated 无完整生日时只能生成中性占位；生产路径应使用 buildKlineFromBaziTimeCycles。 */
export function interpolateKlineData(sparseData: Partial<KlineData>[], birthYear: number): KlineData[] {
  const sparseMap = new Map(sparseData.filter((item) => Number.isFinite(item.age)).map((item) => [Number(item.age), item]));
  const result: KlineData[] = [];
  for (let age = 1; age <= 100; age += 1) {
    const score = Math.round(interpolateScore(sparseMap, age));
    const open = result[result.length - 1]?.close ?? score;
    result.push({
      age,
      year: birthYear + age - 1,
      yearGanZhi: '未计算',
      daYun: '未计算',
      open,
      close: score,
      high: Math.min(100, Math.max(open, score) + 2),
      low: Math.max(0, Math.min(open, score) - 2),
      score,
      summary: readSubstantialSummary(sparseMap.get(age)?.summary),
      wuxingAnalysis: '缺少完整公历生日时，未计算流年干支与大运；评分仅为中性或解释性占位。',
    });
  }
  return result;
}

/**
 * 兼容旧调用的中性占位年谱；无完整生日时不再随机伪造大运或评分。
 */
export function generateLifeKlineData(birthYear: number, gender: '男' | '女'): KlineData[] {
  void gender;
  return interpolateKlineData([], birthYear);
}
