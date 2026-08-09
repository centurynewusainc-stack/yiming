import { pickBaziFollowUpTopicId, resolveBaziTopicMeta } from './baziPromptContext'
import { formatFollowUpMisreadingSuffix } from './followUpMisreadingHint'
import { pickLiuyaoFollowUpTopicId, resolveLiuyaoTopicMeta } from './liuyaoPromptContext'
import { pickPalmistryFollowUpTopicId, resolvePalmistryTopicMeta } from './palmistryPromptContext'
import { pickQimenFollowUpTopicId, resolveQimenTopicMeta } from './qimenPromptContext'
import { pickZhougongFollowUpTopicId, resolveZhougongTopicMeta } from './zhougongPromptContext'

const resolveTopicMeta = (
  topicId: string,
): { title: string; misreadings: string } | null =>
  resolveLiuyaoTopicMeta(topicId) ??
  resolveQimenTopicMeta(topicId) ??
  resolveBaziTopicMeta(topicId) ??
  resolveZhougongTopicMeta(topicId) ??
  resolvePalmistryTopicMeta(topicId)

/** 主题 ID → 中文标题（无则回退 ID） */
export const resolveKnowledgeTopicTitle = (topicId: string): string =>
  resolveTopicMeta(topicId)?.title ?? topicId

/** 兜底/审计盘面标记：知识依据用中文标题 */
export const formatKnowledgeBasisSignal = (topicId: string): string =>
  `知识依据：${resolveKnowledgeTopicTitle(topicId)}`

export const pickFollowUpTopicIdForMethod = (
  method: string,
  divinationData: unknown = {},
): string | null => {
  if (method === 'liuyao') return pickLiuyaoFollowUpTopicId(divinationData)
  if (method === 'qimen') return pickQimenFollowUpTopicId(divinationData)
  if (method === 'bazi') return pickBaziFollowUpTopicId(divinationData)
  if (method === 'zhougong') return pickZhougongFollowUpTopicId(divinationData)
  if (method === 'palmistry') return pickPalmistryFollowUpTopicId(divinationData)
  return null
}

/** 专项报告「误判提醒」追加一条与追问同源的 Common Misreadings 短句 */
export const buildMethodMisreadingWarning = (
  method: string,
  divinationData: unknown = {},
): string => {
  const topicId = pickFollowUpTopicIdForMethod(method, divinationData)
  if (!topicId) return ''
  const meta = resolveTopicMeta(topicId)
  if (!meta?.misreadings.trim()) return ''
  const suffix = formatFollowUpMisreadingSuffix(meta.misreadings)
  return suffix.replace(/^；/, '')
}
