/** 盘面可选字符串：空白壳视为缺失 */
export const readChartString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined

/** 实质盘面文本：排除空白与仅标点/间隔符（与程序空壳取值同源） */
export const hasSubstantialChartText = (value: string): boolean =>
  /[^\s·・\-—–（）()【】[\]「」""'']/u.test(value)

/** 可选字符串：空白或仅标点壳视为缺失（解梦/手相等散文字段） */
export const readSubstantialChartString = (value: unknown): string | undefined => {
  const text = readChartString(value)
  return text && hasSubstantialChartText(text) ? text : undefined
}

/** 干支拆分：须实质文本且至少两字；空白/仅标点壳视为缺失 */
export const readGanZhiParts = (
  value: unknown,
): { ganZhi: string; stem: string; branch: string } | undefined => {
  const ganZhi = readSubstantialChartString(value)
  if (!ganZhi || ganZhi.length < 2) return undefined
  const stem = ganZhi.charAt(0)
  const branch = ganZhi.charAt(1)
  if (!hasSubstantialChartText(stem) || !hasSubstantialChartText(branch)) return undefined
  return { ganZhi, stem, branch }
}

/** 六爻六支：须恰为 6 条且无空白/仅标点壳 */
export const readYaoBranches = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value) || value.length !== 6) return undefined
  const branches = value.map((item) => readSubstantialChartString(item))
  if (branches.some((item) => !item)) return undefined
  return branches as string[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** 从 fourPillars / pillars 读柱支；空白/仅标点壳视为缺失 */
export const readNamedPillarBranch = (
  divinationData: unknown,
  pillar: 'year' | 'month' | 'day' | 'hour',
): string | undefined => {
  if (!isRecord(divinationData)) return undefined
  const fourPillars = isRecord(divinationData.fourPillars) ? divinationData.fourPillars : null
  const named = fourPillars && isRecord(fourPillars[pillar]) ? fourPillars[pillar] : null
  const fromNamed = named ? readSubstantialChartString(named.branch) : undefined
  if (fromNamed) return fromNamed
  const pillars = isRecord(divinationData.pillars) ? divinationData.pillars : null
  return pillars ? readGanZhiParts(pillars[pillar])?.branch : undefined
}

/** 从 fourPillars / pillars 读日柱干支；空白/仅标点壳视为缺失 */
export const readNamedDayGanZhi = (divinationData: unknown): string | undefined => {
  if (!isRecord(divinationData)) return undefined
  const fourPillars = isRecord(divinationData.fourPillars) ? divinationData.fourPillars : null
  const day = fourPillars && isRecord(fourPillars.day) ? fourPillars.day : null
  if (day) {
    const stem = readSubstantialChartString(day.stem)
    const branch = readSubstantialChartString(day.branch)
    if (stem && branch) return `${stem}${branch}`
  }
  const pillars = isRecord(divinationData.pillars) ? divinationData.pillars : null
  return pillars ? readGanZhiParts(pillars.day)?.ganZhi : undefined
}
