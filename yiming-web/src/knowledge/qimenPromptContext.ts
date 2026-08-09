import actionWindowRaw from '../../knowledge/qimen/themes/action-window.md?raw'
import dutyAndUsefulPalaceRaw from '../../knowledge/qimen/themes/duty-and-useful-palace.md?raw'
import escapeBureauRaw from '../../knowledge/qimen/themes/escape-bureau.md?raw'
import palaceFlyReadingRaw from '../../knowledge/qimen/themes/palace-fly-reading.md?raw'
import { findQimenDoorPressure, findQimenFanYinPalace, findQimenFuYinPalace, findQimenHourKongWang, findQimenJiXing, findQimenRuMu, findQimenStarPressure, toQimenPalaceLites } from '../games/qimen/yinYangPattern'
import { hasValidQimenBureauSignal } from '../games/qimen/bureauAnchor'
import { hasValidQimenChartSignal } from '../games/qimen/chartAnchor'
import {
  hasValidQimenDutyAnchorSignal,
  readQimenDutyChief,
  readQimenDutyDoor,
  readQimenZhiFuPalace,
  readQimenZhiShiPalace,
} from '../games/qimen/dutyAnchor'
import { hasValidQimenPalacesSignal, readQimenUsefulGod } from '../games/qimen/usefulGod'

import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import type { KnowledgeTopicSection } from './baziKnowledgeTypes'
import { formatFollowUpKnowledgeHintBody, formatFollowUpMisreadingSuffix } from './followUpMisreadingHint'
import { withKnowledgeUsageBoundary, type KnowledgeUsageMode } from './knowledgeUsageBoundary'
import { readSubstantialChartString } from '../games/shared/chartString'

type PromptTopic = {
  id: string
  title: string
  sections: KnowledgeTopicSection[]
}

const toPromptTopic = (id: string, raw: string): PromptTopic => {
  const parsed = parseBaziKnowledgeTopic(raw, { domain: 'qimen', slug: id.replace('qimen.', '') })
  return {
    id,
    title: parsed.normalizedFrontmatter.title,
    sections: parsed.sections,
  }
}

const promptTopics = [
  toPromptTopic('qimen.duty-and-useful-palace', dutyAndUsefulPalaceRaw),
  toPromptTopic('qimen.palace-fly-reading', palaceFlyReadingRaw),
  toPromptTopic('qimen.action-window', actionWindowRaw),
  toPromptTopic('qimen.escape-bureau', escapeBureauRaw),
]

const sectionText = (topic: PromptTopic, heading: string): string =>
  topic.sections.find((section) => section.heading === heading)?.content ?? ''

const compact = (text: string): string => text.replace(/\s+/g, ' ').trim()

export const resolveQimenTopicMeta = (
  topicId: string,
): { title: string; misreadings: string } | null => {
  const topic = promptTopics.find((item) => item.id === topicId)
  if (!topic) return null
  return {
    title: topic.title,
    misreadings: sectionText(topic, 'Common Misreadings'),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

export const selectQimenKnowledgeTopicIds = (divinationData: unknown): string[] => {
  if (!hasValidQimenChartSignal(divinationData)) return []

  const ids = new Set<string>(['qimen.duty-and-useful-palace', 'qimen.action-window'])

  if (isRecord(divinationData) && hasValidQimenBureauSignal(divinationData)) {
    ids.add('qimen.escape-bureau')
  }

  if (isRecord(divinationData) && hasValidQimenPalacesSignal(divinationData.palaces)) {
    ids.add('qimen.palace-fly-reading')
  }

  return [...ids]
}

export const buildQimenKnowledgePromptContext = (
  divinationData: unknown = {},
  mode: KnowledgeUsageMode = 'consultation',
): string => {
  if (!hasValidQimenChartSignal(divinationData)) return ''

  const selectedIds = new Set(selectQimenKnowledgeTopicIds(divinationData))
  const topics = promptTopics
    .filter((topic) => selectedIds.has(topic.id))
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

  return topics ? withKnowledgeUsageBoundary(`奇门知识依据（结构化主题，非 RAG）：\n${topics}`, mode) : ''
}

/** 按盘面信号挑最相关主题，避免永远落在数组首项 */
const toPalaceLites = (divinationData: Record<string, unknown>) =>
  Array.isArray(divinationData.palaces) ? toQimenPalaceLites(divinationData.palaces) : []

const hasFuYinPalace = (divinationData: Record<string, unknown>): boolean =>
  Boolean(findQimenFuYinPalace(toPalaceLites(divinationData)))

const hasFanYinPalace = (divinationData: Record<string, unknown>): boolean =>
  Boolean(findQimenFanYinPalace(toPalaceLites(divinationData)))

const hasJiXingPalace = (divinationData: Record<string, unknown>): boolean => {
  const usefulGod = readQimenUsefulGod(divinationData.usefulGod)
  return Boolean(
    findQimenJiXing(toPalaceLites(divinationData), {
      usefulGodPalace: usefulGod?.palacePosition,
      zhiShiPalace: readQimenZhiShiPalace(divinationData.zhiShiPalace) ?? undefined,
      zhiFuPalace: readQimenZhiFuPalace(divinationData.zhiFuPalace) ?? undefined,
    }),
  )
}

const hasRuMuPalace = (divinationData: Record<string, unknown>): boolean => {
  const usefulGod = readQimenUsefulGod(divinationData.usefulGod)
  return Boolean(
    findQimenRuMu(toPalaceLites(divinationData), {
      usefulGodPalace: usefulGod?.palacePosition,
      zhiShiPalace: readQimenZhiShiPalace(divinationData.zhiShiPalace) ?? undefined,
      zhiFuPalace: readQimenZhiFuPalace(divinationData.zhiFuPalace) ?? undefined,
    }),
  )
}

const hasDoorPressure = (divinationData: Record<string, unknown>): boolean =>
  Boolean(
    findQimenDoorPressure(toPalaceLites(divinationData), {
      dutyDoor: readQimenDutyDoor(divinationData.dutyDoor) ?? undefined,
      zhiShiPalace: readQimenZhiShiPalace(divinationData.zhiShiPalace) ?? undefined,
    }),
  )

const hasStarPressure = (divinationData: Record<string, unknown>): boolean =>
  Boolean(
    findQimenStarPressure(toPalaceLites(divinationData), {
      dutyChief: readQimenDutyChief(divinationData.dutyChief) ?? undefined,
      zhiFuPalace: readQimenZhiFuPalace(divinationData.zhiFuPalace) ?? undefined,
    }),
  )

const hasHourKongWang = (divinationData: Record<string, unknown>): boolean =>
  Boolean(
    findQimenHourKongWang({
      xunShou: readSubstantialChartString(divinationData.xunShou),
      hourGanZhi: readSubstantialChartString(divinationData.hour),
    }),
  )

export const pickQimenFollowUpTopicId = (divinationData: unknown = {}): string | null => {
  if (!hasValidQimenChartSignal(divinationData)) return null

  const selected = new Set(selectQimenKnowledgeTopicIds(divinationData))
  if (!isRecord(divinationData)) {
    return selected.has('qimen.duty-and-useful-palace')
      ? 'qimen.duty-and-useful-palace'
      : [...selected][0] ?? null
  }

  const hasDutyAnchor = hasValidQimenDutyAnchorSignal(divinationData)
  const hasPalaces = hasValidQimenPalacesSignal(divinationData.palaces)
  const hasFuYin = hasFuYinPalace(divinationData)
  const hasFanYin = hasFanYinPalace(divinationData)
  const hasJiXing = hasJiXingPalace(divinationData)
  const hasRuMu = hasRuMuPalace(divinationData)
  const hasDoor = hasDoorPressure(divinationData)
  const hasStar = hasStarPressure(divinationData)
  const hasKongWang = hasHourKongWang(divinationData)
  const hasBureau = hasValidQimenBureauSignal(divinationData)
  const hasPalaceFlySignal =
    hasFuYin || hasFanYin || hasJiXing || hasRuMu || hasDoor || hasStar || hasKongWang

  const priority = [
    ...(hasPalaceFlySignal ? (['qimen.palace-fly-reading'] as const) : []),
    ...(hasDutyAnchor ? (['qimen.duty-and-useful-palace'] as const) : []),
    ...(hasPalaces && !hasPalaceFlySignal ? (['qimen.palace-fly-reading'] as const) : []),
    ...(hasBureau ? (['qimen.escape-bureau'] as const) : []),
    'qimen.action-window',
    'qimen.duty-and-useful-palace',
  ]

  return priority.find((id) => selected.has(id)) ?? [...selected][0] ?? null
}

export const buildQimenFollowUpKnowledgeHint = (divinationData: unknown = {}): string => {
  if (!hasValidQimenChartSignal(divinationData)) return ''

  const topicId = pickQimenFollowUpTopicId(divinationData)
  const topic = topicId ? promptTopics.find((item) => item.id === topicId) : undefined
  if (!topic) return ''
  const rules = compact(sectionText(topic, 'Interpretation Rules'))
  const guidance = compact(sectionText(topic, 'Output Guidance'))
  const record = isRecord(divinationData) ? divinationData : null
  const hasRuMu = record ? hasRuMuPalace(record) : false
  const hasJiXing = record ? hasJiXingPalace(record) : false
  const hasFuYin = record ? hasFuYinPalace(record) : false
  const hasFanYin = record ? hasFanYinPalace(record) : false
  const hasDoor = record ? hasDoorPressure(record) : false
  const hasStar = record ? hasStarPressure(record) : false
  const hasKongWang = record ? hasHourKongWang(record) : false
  const preferredBullet =
    rules
      .split(/(?=-\s)/)
      .map((item) => item.trim())
      .find((item) =>
        hasRuMu
          ? item.includes('入墓')
          : hasJiXing
            ? item.includes('击刑')
            : hasFuYin
              ? item.includes('伏吟')
              : hasFanYin
                ? item.includes('反吟')
                : hasDoor
                  ? item.includes('门迫')
                  : hasStar
                    ? item.includes('星迫')
                    : hasKongWang
                      ? item.includes('空亡')
                      : item.includes('同门象消歧') ||
                        item.includes('类别门象') ||
                        item.includes('事业/综合→开门') ||
                        item.includes('先确认局数') ||
                        item.includes('读宫顺序') ||
                        item.includes('不得凭印象'),
      ) ?? ''
  const source = preferredBullet || rules || guidance
  if (!source) return ''
  const mis = formatFollowUpMisreadingSuffix(sectionText(topic, 'Common Misreadings'))
  return formatFollowUpKnowledgeHintBody(topic.title, source, mis)
}
