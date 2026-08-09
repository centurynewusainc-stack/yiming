import { readNamedPillarBranch, readNamedDayGanZhi } from '../games/shared/chartString'
import dayMasterStrengthRaw from '../../knowledge/bazi/themes/day-master-strength.md?raw'
import fiveElementsBalanceRaw from '../../knowledge/bazi/themes/five-elements-balance.md?raw'
import hiddenStemsRootsRaw from '../../knowledge/bazi/themes/hidden-stems-roots.md?raw'
import tenGodsBasicsRaw from '../../knowledge/bazi/themes/ten-gods-basics.md?raw'
import timingPhaseJudgmentRaw from '../../knowledge/bazi/themes/timing-phase-judgment.md?raw'
import usefulGodDirectionRaw from '../../knowledge/bazi/themes/useful-god-direction.md?raw'

import { findBaziDayHourRelation } from '../games/bazi/engine/dayHourRelation'
import { findBaziDayMonthRelation } from '../games/bazi/engine/dayMonthRelation'
import { findBaziDayYearRelation } from '../games/bazi/engine/dayYearRelation'
import { findBaziMonthHourRelation } from '../games/bazi/engine/monthHourRelation'
import { findBaziYearMonthRelation } from '../games/bazi/engine/yearMonthRelation'
import { findBaziYearHourRelation } from '../games/bazi/engine/yearHourRelation'
import { hasValidBaziChartSignal, hasBaziSkippedReason } from '../games/bazi/chartAnchor'
import { findBaziKongWang } from '../games/bazi/engine/kongWang'
import { hasValidDayMasterStrengthSignal } from '../games/bazi/engine/dayMasterStrength'
import { hasValidDayMasterSignal } from '../games/bazi/engine/dayMasterStem'
import { hasValidDayMasterRootsSignal } from '../games/bazi/engine/dayMasterRoots'
import { hasValidHiddenStemsSignal } from '../games/bazi/engine/hiddenStems'
import { hasValidTenGodsSignal, readMonthTenGod } from '../games/bazi/engine/tenGods'
import { hasValidTwelveStagesSignal } from '../games/bazi/engine/twelveStages'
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
  const parsed = parseBaziKnowledgeTopic(raw, { domain: 'bazi', slug: id.replace('bazi.', '') })

  return {
    id,
    title: parsed.normalizedFrontmatter.title,
    sections: parsed.sections,
  }
}

const promptTopics = [
  toPromptTopic('bazi.day-master-strength', dayMasterStrengthRaw),
  toPromptTopic('bazi.five-elements-balance', fiveElementsBalanceRaw),
  toPromptTopic('bazi.ten-gods-basics', tenGodsBasicsRaw),
  toPromptTopic('bazi.useful-god-direction', usefulGodDirectionRaw),
  toPromptTopic('bazi.timing-phase-judgment', timingPhaseJudgmentRaw),
  toPromptTopic('bazi.hidden-stems-roots', hiddenStemsRootsRaw),
]

const sectionText = (topic: PromptTopic, heading: string): string =>
  topic.sections.find((section) => section.heading === heading)?.content ?? ''

const compact = (text: string): string => text.replace(/\s+/g, ' ').trim()

export const resolveBaziTopicMeta = (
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

const hasSkippedBaziChart = (divinationData: unknown): boolean => hasBaziSkippedReason(divinationData)

/** 显式 blank dayMaster 且无有效强弱时，不注入日主强弱主题（与 hasValidDayMasterSignal 对齐） */
const shouldIncludeDayMasterStrengthTopic = (divinationData: unknown): boolean => {
  if (!isRecord(divinationData)) return true
  if (!('dayMaster' in divinationData)) return true
  if (hasValidDayMasterSignal(divinationData.dayMaster)) return true
  return hasValidDayMasterStrengthSignal(divinationData.dayMasterStrength)
}

export const selectBaziKnowledgeTopicIds = (divinationData: unknown): string[] => {
  // 跳过排盘时不要注入用神/日主等主题，避免与「请先补全出生信息」线索矛盾
  if (hasSkippedBaziChart(divinationData)) return []
  if (!hasValidBaziChartSignal(divinationData)) return []
  if (!isRecord(divinationData)) return []

  const ids = new Set<string>(['bazi.five-elements-balance', 'bazi.useful-god-direction'])

  if (shouldIncludeDayMasterStrengthTopic(divinationData)) {
    ids.add('bazi.day-master-strength')
  }

  if (hasValidTenGodsSignal(divinationData.tenGods)) {
    ids.add('bazi.ten-gods-basics')
  }

  if (
    hasValidTwelveStagesSignal(divinationData.twelveStages) ||
    hasValidDayMasterStrengthSignal(divinationData.dayMasterStrength)
  ) {
    ids.add('bazi.timing-phase-judgment')
  }

  const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
    readNamedPillarBranch(divinationData, pillar)
  const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
  if (
    findBaziDayMonthRelation({
      dayBranch: readPillarBranch('day'),
      monthBranch: readPillarBranch('month'),
    }) ||
    findBaziDayHourRelation({
      dayBranch: readPillarBranch('day'),
      hourBranch: readPillarBranch('hour'),
    }) ||
    findBaziDayYearRelation({
      dayBranch: readPillarBranch('day'),
      yearBranch: readPillarBranch('year'),
    }) ||
    findBaziMonthHourRelation({
      monthBranch: readPillarBranch('month'),
      hourBranch: readPillarBranch('hour'),
    }) ||
    findBaziYearMonthRelation({
      yearBranch: readPillarBranch('year'),
      monthBranch: readPillarBranch('month'),
    }) ||
    findBaziYearHourRelation({
      yearBranch: readPillarBranch('year'),
      hourBranch: readPillarBranch('hour'),
    }) ||
    findBaziKongWang({
      dayGanZhi: readDayGanZhi(),
      yearBranch: readPillarBranch('year'),
      monthBranch: readPillarBranch('month'),
      hourBranch: readPillarBranch('hour'),
    })
  ) {
    ids.add('bazi.timing-phase-judgment')
  }

  if (hasValidHiddenStemsSignal(divinationData.hiddenStems) || hasValidDayMasterRootsSignal(divinationData.dayMasterRoots)) {
    ids.add('bazi.hidden-stems-roots')
  }

  return [...ids]
}

export const buildBaziKnowledgePromptContext = (
  divinationData: unknown = {},
  mode: KnowledgeUsageMode = 'consultation',
): string => {
  if (hasSkippedBaziChart(divinationData)) {
    return withKnowledgeUsageBoundary(
      '八字排盘已跳过，暂不注入主题知识；请先补全出生信息后再排盘。',
      mode,
    )
  }
  if (!hasValidBaziChartSignal(divinationData)) return ''

  const selectedIds = new Set(selectBaziKnowledgeTopicIds(divinationData))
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

  return withKnowledgeUsageBoundary(
    `八字知识依据（来自项目内已校验的主题资产，已按本次排盘信号筛选）：
${topics.join('\n\n')}`,
    mode,
  )
}

/** 按排盘信号挑最相关主题，避免永远落在数组首项 */
export const pickBaziFollowUpTopicId = (divinationData: unknown = {}): string | null => {
  if (hasSkippedBaziChart(divinationData)) return null
  if (!hasValidBaziChartSignal(divinationData)) return null
  if (!isRecord(divinationData)) return null

  const selected = new Set(selectBaziKnowledgeTopicIds(divinationData))

  const hasRoots =
    hasValidHiddenStemsSignal(divinationData.hiddenStems) ||
    hasValidDayMasterRootsSignal(divinationData.dayMasterRoots)
  const hasTenGods = hasValidTenGodsSignal(divinationData.tenGods)
  const hasMonthTenGod = readMonthTenGod(divinationData.tenGods) !== null
  const hasStrength =
    hasValidDayMasterStrengthSignal(divinationData.dayMasterStrength) ||
    hasValidTwelveStagesSignal(divinationData.twelveStages)
  const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
    readNamedPillarBranch(divinationData, pillar)
  const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
  const hasPhasePattern = Boolean(
    findBaziDayMonthRelation({
      dayBranch: readPillarBranch('day'),
      monthBranch: readPillarBranch('month'),
    }) ||
      findBaziDayHourRelation({
        dayBranch: readPillarBranch('day'),
        hourBranch: readPillarBranch('hour'),
      }) ||
      findBaziDayYearRelation({
        dayBranch: readPillarBranch('day'),
        yearBranch: readPillarBranch('year'),
      }) ||
      findBaziMonthHourRelation({
        monthBranch: readPillarBranch('month'),
        hourBranch: readPillarBranch('hour'),
      }) ||
      findBaziYearMonthRelation({
        yearBranch: readPillarBranch('year'),
        monthBranch: readPillarBranch('month'),
      }) ||
      findBaziYearHourRelation({
        yearBranch: readPillarBranch('year'),
        hourBranch: readPillarBranch('hour'),
      }) ||
      findBaziKongWang({
        dayGanZhi: readDayGanZhi(),
        yearBranch: readPillarBranch('year'),
        monthBranch: readPillarBranch('month'),
        hourBranch: readPillarBranch('hour'),
      }),
  )

  const priority = [
    ...(hasPhasePattern ? (['bazi.timing-phase-judgment'] as const) : []),
    ...(hasMonthTenGod ? (['bazi.ten-gods-basics'] as const) : []),
    ...(hasRoots ? (['bazi.hidden-stems-roots'] as const) : []),
    ...(hasTenGods && !hasMonthTenGod ? (['bazi.ten-gods-basics'] as const) : []),
    ...(hasStrength ? (['bazi.timing-phase-judgment', 'bazi.day-master-strength'] as const) : []),
    'bazi.useful-god-direction',
    'bazi.five-elements-balance',
    'bazi.day-master-strength',
  ]

  return priority.find((id) => selected.has(id)) ?? [...selected][0] ?? null
}

export const buildBaziFollowUpKnowledgeHint = (divinationData: unknown = {}): string => {
  const topicId = pickBaziFollowUpTopicId(divinationData)
  const topic = topicId ? promptTopics.find((item) => item.id === topicId) : undefined
  if (!topic) return ''
  const rules = compact(sectionText(topic, 'Interpretation Rules'))
  const guidance = compact(sectionText(topic, 'Output Guidance'))

  let phaseNeedle: string | null = null
  if (topicId === 'bazi.timing-phase-judgment' && isRecord(divinationData)) {
    const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
      readNamedPillarBranch(divinationData, pillar)
    const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
    const dayBranch = readPillarBranch('day')
    const monthBranch = readPillarBranch('month')
    const yearBranch = readPillarBranch('year')
    const hourBranch = readPillarBranch('hour')
    const phaseHit =
      ([
        { prefix: '日月', rel: findBaziDayMonthRelation({ dayBranch, monthBranch }) },
        { prefix: '日时', rel: findBaziDayHourRelation({ dayBranch, hourBranch }) },
        { prefix: '年日', rel: findBaziDayYearRelation({ dayBranch, yearBranch }) },
        { prefix: '月时', rel: findBaziMonthHourRelation({ monthBranch, hourBranch }) },
        { prefix: '年月', rel: findBaziYearMonthRelation({ yearBranch, monthBranch }) },
        { prefix: '年时', rel: findBaziYearHourRelation({ yearBranch, hourBranch }) },
      ] as const).find((item) => item.rel) ?? null
    if (phaseHit?.rel) {
      phaseNeedle = `${phaseHit.prefix}${phaseHit.rel.kind}`
    } else if (
      findBaziKongWang({
        dayGanZhi: readDayGanZhi(),
        yearBranch,
        monthBranch,
        hourBranch,
      })
    ) {
      phaseNeedle = '空亡'
    }
  }

  const preferredBullet =
    rules
      .split(/(?=-\s)/)
      .map((item) => item.trim())
      .find((item) =>
        phaseNeedle
          ? item.includes(phaseNeedle)
          : topicId === 'bazi.timing-phase-judgment'
            ? item.includes('先结构，后时机') ||
              item.includes('7/30/90') ||
              item.includes('节奏管理') ||
              item.includes('观察节点')
            : topicId === 'bazi.hidden-stems-roots'
              ? item.includes('通根') || item.includes('藏干') || item.includes('无根透干')
              : item.includes('同十神消歧') ||
                item.includes('事业→') ||
                item.includes('类别回扣') ||
                item.includes('月柱') ||
                item.includes('heuristic'),
      ) ?? ''
  const source = preferredBullet || rules || guidance
  if (!source) return ''
  const mis = formatFollowUpMisreadingSuffix(sectionText(topic, 'Common Misreadings'))
  return formatFollowUpKnowledgeHintBody(topic.title, source, mis)
}
