import { resolveKnowledgeTopicTitle } from '../knowledge/knowledgeTopicLabel'
import { hasSubstantialChartText } from '../games/shared/chartString'

/** 程序盘面信号关键词：免费报告 / 分享摘要 / 合并依据同源 */
export const PROGRAM_SIGNAL_MARKERS = [
  '用神',
  '应期',
  '日主',
  '当前大运',
  '当前流年',
  '知识依据',
  '核心意象',
  '梦境主题',
  '情绪底色',
  '掌纹整体',
  '生命线',
  '智慧线',
  '感情线',
  '通根',
  '十神',
  '月令长生',
  '日柱纳音',
  '局数',
  '变爻',
  '动爻日辰',
  '六亲',
  '六神',
  '值使门',
  '值符星',
  '值符落宫',
  '值使落宫',
  '伏吟',
  '反吟',
  '门迫',
  '星迫',
  '空亡',
  '击刑',
  '入墓',
  '世应六冲',
  '世应六合',
  '世应六害',
  '世应相刑',
  '日月六冲',
  '日月六合',
  '日月六害',
  '日月相刑',
  '日月半合',
  '日时六冲',
  '日时六合',
  '日时六害',
  '日时相刑',
  '日时半合',
  '年日六冲',
  '年日六合',
  '年日六害',
  '年日相刑',
  '年日半合',
  '月时六冲',
  '月时六合',
  '月时六害',
  '月时相刑',
  '月时半合',
  '年月六冲',
  '年月六合',
  '年月六害',
  '年月相刑',
  '年月半合',
  '年时六冲',
  '年时六合',
  '年时六害',
  '年时相刑',
  '年时半合',
  '月破',
  '日破',
  '化进',
  '化退',
  '日害',
  '月害',
  '日刑',
  '月刑',
  '日半合',
  '月半合',
  '三合',
  '出生信息',
] as const

export const isProgramSignal = (signal: string): boolean =>
  PROGRAM_SIGNAL_MARKERS.some((marker) => signal.includes(marker))

/** 程序标签后无有效取值（如「核心意象：」「生命线：   」「用神：（）」）不算有效盘面信号 */
export const isBlankProgramSignalShell = (signal: string): boolean => {
  const trimmed = signal.trim()
  if (!trimmed) return true
  if (!isProgramSignal(trimmed)) return false

  const colonIndex = trimmed.search(/[：:]/)
  if (colonIndex < 0) return false

  const value = trimmed.slice(colonIndex + 1).trim()
  if (!value) return true
  // 仅剩标点/间隔符，无实质取值
  return !/[^\s·・\-—–（）()【】[\]「」""'']/u.test(value)
}

/** 审计用知识主题标记 */
export const isKnowledgeBasisSignal = (signal: string): boolean => signal.includes('知识依据')

/** 用户可见知识框架标签（由知识依据改写而来） */
export const isKnowledgeFrameworkSignal = (signal: string): boolean => signal.includes('知识框架')

export const filterProgramSignals = (signals: string[]): string[] =>
  signals.filter(isProgramSignal)

/** 用户可见盘面线索：排除原始「知识依据」、已改写「知识框架」与空壳标签 */
export const filterChartProgramSignals = (signals: string[]): string[] =>
  filterProgramSignals(signals).filter(
    (signal) =>
      !isKnowledgeBasisSignal(signal) &&
      !isKnowledgeFrameworkSignal(signal) &&
      !isBlankProgramSignalShell(signal),
  )

/** 记忆时间线 / 列表摘要等：取首条盘面程序线索 */
export const firstProgramHint = (signals: string[]): string | undefined =>
  filterChartProgramSignals(signals)[0]

/** 知识依据 → 用户可读「知识框架：中文标题」；无法解析的 slug 则隐藏 */
export const toKnowledgeFrameworkLabel = (signal: string): string | null => {
  if (!isKnowledgeBasisSignal(signal)) return null
  const raw = signal.replace(/^.*?知识依据：\s*/u, '').trim()
  if (!raw || !hasSubstantialChartText(raw)) return null
  const title = raw.includes('.') ? resolveKnowledgeTopicTitle(raw) : raw
  if (!title || title.includes('.') || !hasSubstantialChartText(title)) return null
  return `知识框架：${title}`
}

/** 知识依据/旧 sync 固化的知识框架：改写 slug、丢弃空壳与未知 slug */
export const toSanitizedKnowledgeFrameworkLabel = (signal: string): string | null => {
  const trimmed = signal.trim()
  if (!trimmed) return null
  if (isKnowledgeBasisSignal(trimmed)) return toKnowledgeFrameworkLabel(trimmed)
  if (!trimmed.startsWith('知识框架：')) return null
  const payload = trimmed.slice('知识框架：'.length).trim()
  if (!payload || !hasSubstantialChartText(payload)) return null
  if (payload.includes('.')) {
    const title = resolveKnowledgeTopicTitle(payload)
    if (!title || title.includes('.') || !hasSubstantialChartText(title)) return null
    return `知识框架：${title}`
  }
  return `知识框架：${payload}`
}

/** 列表摘要兜底：仅有知识依据/已改写知识框架时回填可读标签 */
export const firstKnowledgeFrameworkHint = (signals: string[]): string | undefined => {
  for (const signal of signals) {
    const label = toSanitizedKnowledgeFrameworkLabel(signal)
    if (label) return label
  }
  return undefined
}

/** 记忆时间线写入：盘面优先，否则落知识框架标签 */
export const resolveMemoryProgramHint = (signals: string[]): string | undefined =>
  firstProgramHint(signals) ?? firstKnowledgeFrameworkHint(signals)

/** 列表/同步投影：单条 basisSignal 清洗（与 backend sanitizeBasisSignal 同源） */
export const sanitizeBasisSignal = (item: unknown): string | null => {
  if (typeof item !== 'string' || !item.trim()) return null
  const text = item.trim()
  if (!hasSubstantialChartText(text) || isBlankProgramSignalShell(text)) return null
  if (isKnowledgeBasisSignal(text) || text.startsWith('知识框架：')) {
    return toSanitizedKnowledgeFrameworkLabel(text)
  }
  return text
}

/** 列表/同步投影：改写知识 slug、丢弃空壳、去重并限长（与 backend sanitizeBasisSignals 同源） */
export const sanitizeBasisSignals = (items: unknown[], limit = 5): string[] => {
  if (!Array.isArray(items)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    const sanitized = sanitizeBasisSignal(item)
    if (!sanitized || seen.has(sanitized)) continue
    seen.add(sanitized)
    result.push(sanitized)
    if (result.length >= limit) break
  }
  return result
}

/** 档案时间线展示：兼容旧知识 slug，区分程序线索 / 知识框架 */
export const formatMemoryProgramHintLine = (hint: string | undefined): string | null => {
  if (typeof hint !== 'string') return null
  const trimmed = hint.trim()
  if (!trimmed || !hasSubstantialChartText(trimmed)) return null
  if (isBlankProgramSignalShell(trimmed)) return null
  if (isKnowledgeBasisSignal(trimmed) || trimmed.startsWith('知识框架：')) {
    return toSanitizedKnowledgeFrameworkLabel(trimmed)
  }
  const cleaned = stripKnowledgeBasisText(trimmed)
  if (!cleaned || !hasSubstantialChartText(cleaned)) return null
  if (cleaned.startsWith('知识框架：')) return cleaned
  return `程序线索：${cleaned}`
}

/** 页面证据区展示：与分享/列表同源 sanitize + 盘面优先 */
export const displayChartSignals = (signals: unknown[], limit = 5): string[] =>
  preferProgramSignals(sanitizeBasisSignals(signals, limit))

/** 单条依据标签展示：改写 slug、丢弃空壳（与 displayChartSignals 同源） */
export const displayChartSignalLabel = (raw: unknown): string | null => sanitizeBasisSignal(raw)

/** 展示用：盘面优先，知识依据改写为知识框架（中文标题） */
export const preferProgramSignals = (signals: string[]): string[] => {
  const chart = filterChartProgramSignals(signals)
  const frameworks = signals
    .map((signal) => toSanitizedKnowledgeFrameworkLabel(signal))
    .filter((item): item is string => Boolean(item))
    .slice(0, 1)
  const rest = signals.filter(
    (signal) =>
      !isKnowledgeBasisSignal(signal) &&
      !isKnowledgeFrameworkSignal(signal) &&
      !isBlankProgramSignalShell(signal) &&
      !chart.includes(signal),
  )
  const preferred = [...chart, ...frameworks, ...rest]
  if (preferred.length === 0) {
    return signals.filter(
      (signal) =>
        !isKnowledgeBasisSignal(signal) &&
        !isKnowledgeFrameworkSignal(signal) &&
        !isBlankProgramSignalShell(signal),
    )
  }
  return Array.from(new Set(preferred))
}

/** 正文清洗：去掉「知识依据：…」片段，避免 explanation 泄漏 slug */
export const stripKnowledgeBasisText = (text: string): string => {
  if (!text) return text
  return text
    .replace(/知识依据：\s*[^\s，。；;、]+/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s+([，。；;])/gu, '$1')
    .replace(/([，。；;])\s+/gu, '$1')
    .trim()
}

/** 展示正文：去知识依据后仍须实质文本，拒仅标点壳 */
export const sanitizeDisplayProse = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  const text = stripKnowledgeBasisText(value)
  return hasSubstantialChartText(text) ? text : ''
}

/** 免费 explanation 是否保留程序线索段 */
export const PROGRAM_EXPLANATION_MARKERS = [
  '程序用神',
  '程序应期',
  '程序强弱',
  '程序用神宫',
  '程序梦象',
  '程序主线',
  '程序通根',
  '程序十神',
  '程序月令',
  '程序日柱纳音',
  '程序局数',
  '程序排盘跳过',
  '程序变爻',
  '程序动爻日辰',
  '程序六亲',
  '程序六神',
  '程序伏吟',
  '程序反吟',
  '程序门迫',
  '程序星迫',
  '程序空亡',
  '程序击刑',
  '程序入墓',
  '程序世应六冲',
  '程序世应六合',
  '程序世应六害',
  '程序世应相刑',
  '程序日月六冲',
  '程序日月六合',
  '程序日月六害',
  '程序日月相刑',
  '程序日月半合',
  '程序日时六冲',
  '程序日时六合',
  '程序日时六害',
  '程序日时相刑',
  '程序日时半合',
  '程序年日六冲',
  '程序年日六合',
  '程序年日六害',
  '程序年日相刑',
  '程序年日半合',
  '程序月时六冲',
  '程序月时六合',
  '程序月时六害',
  '程序月时相刑',
  '程序月时半合',
  '程序年月六冲',
  '程序年月六合',
  '程序年月六害',
  '程序年月相刑',
  '程序年月半合',
  '程序年时六冲',
  '程序年时六合',
  '程序年时六害',
  '程序年时相刑',
  '程序年时半合',
  '程序月破',
  '程序日破',
  '程序化进',
  '程序化退',
  '程序日害',
  '程序月害',
  '程序日刑',
  '程序月刑',
  '程序日半合',
  '程序月半合',
  '程序三合',
  '程序值使',
  '程序值符',
] as const

export const keepsProgramExplanation = (explanation: string): boolean =>
  PROGRAM_EXPLANATION_MARKERS.some((marker) => explanation.includes(marker))
