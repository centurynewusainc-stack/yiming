import mainLinesPressureRaw from '../../knowledge/palmistry/themes/main-lines-pressure.md?raw'

import { hasValidPalmistryChartSignal } from '../games/palmistry/mainLineAnchor'

import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import type { KnowledgeTopicSection } from './baziKnowledgeTypes'
import { formatFollowUpKnowledgeHintBody, formatFollowUpMisreadingSuffix } from './followUpMisreadingHint'
import { withKnowledgeUsageBoundary, type KnowledgeUsageMode } from './knowledgeUsageBoundary'

type PromptTopic = {
  id: string
  title: string
  sections: KnowledgeTopicSection[]
}

const toPromptTopic = (id: string, raw: string): PromptTopic => {
  const parsed = parseBaziKnowledgeTopic(raw, { domain: 'palmistry', slug: id.replace('palmistry.', '') })
  return {
    id,
    title: parsed.normalizedFrontmatter.title,
    sections: parsed.sections,
  }
}

const promptTopics = [toPromptTopic('palmistry.main-lines-pressure', mainLinesPressureRaw)]

const sectionText = (topic: PromptTopic, heading: string): string =>
  topic.sections.find((section) => section.heading === heading)?.content ?? ''

const compact = (text: string): string => text.replace(/\s+/g, ' ').trim()

export const resolvePalmistryTopicMeta = (
  topicId: string,
): { title: string; misreadings: string } | null => {
  const topic = promptTopics.find((item) => item.id === topicId)
  if (!topic) return null
  return {
    title: topic.title,
    misreadings: sectionText(topic, 'Common Misreadings'),
  }
}

export const buildPalmistryKnowledgePromptContext = (
  divinationData: unknown = {},
  mode: KnowledgeUsageMode = 'consultation',
): string => {
  if (!hasValidPalmistryChartSignal(divinationData)) return ''

  const topics = promptTopics
    .map((topic) => {
      const interpretationRules = compact(sectionText(topic, 'Interpretation Rules'))
      const commonMisreadings = compact(sectionText(topic, 'Common Misreadings'))
      const outputGuidance = compact(sectionText(topic, 'Output Guidance'))

      return [
        `主题：${topic.title}（${topic.id}）`,
        interpretationRules && `解释规则：${interpretationRules}`,
        commonMisreadings && `避免误判：${commonMisreadings}`,
        outputGuidance && `输出要求：${outputGuidance}`,
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n\n')

  return topics ? withKnowledgeUsageBoundary(`手相知识依据（结构化主题，非 RAG）：\n${topics}`, mode) : ''
}

export const buildPalmistryFollowUpKnowledgeHint = (divinationData: unknown = {}): string => {
  if (!hasValidPalmistryChartSignal(divinationData)) return ''
  const topic = promptTopics[0]
  if (!topic) return ''
  const rules = compact(sectionText(topic, 'Interpretation Rules'))
  const guidance = compact(sectionText(topic, 'Output Guidance'))
  const bullets = rules
    .split(/(?=-\s)/)
    .map((item) => item.trim())
    .filter(Boolean)
  const preferredBullet =
    bullets.find(
      (item) => item.includes('同议题消歧') || item.includes('事业→') || item.includes('结合用户问题'),
    ) ||
    bullets.find((item) => item.includes('医疗诊断')) ||
    ''
  const source = preferredBullet || rules || guidance
  if (!source) return ''
  const mis = formatFollowUpMisreadingSuffix(sectionText(topic, 'Common Misreadings'))
  return formatFollowUpKnowledgeHintBody(topic.title, source, mis)
}

export const pickPalmistryFollowUpTopicId = (divinationData: unknown = {}): string | null =>
  hasValidPalmistryChartSignal(divinationData) ? promptTopics[0]?.id ?? null : null

