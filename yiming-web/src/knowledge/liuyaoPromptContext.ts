import movingDayRelationsRaw from '../../knowledge/liuyao/themes/moving-day-relations.md?raw'
import sixRelationsSpiritsRaw from '../../knowledge/liuyao/themes/six-relations-spirits.md?raw'
import worldResponseUseGodRaw from '../../knowledge/liuyao/themes/world-response-use-god.md?raw'
import yingqiWindowRaw from '../../knowledge/liuyao/themes/yingqi-window.md?raw'

import { hasValidLiuyaoChartSignal } from '../games/liuyao/chartAnchor'
import { hasValidUseGodSignal } from '../games/liuyao/useGod'
import { findLiuyaoKongWang } from '../games/liuyao/kongWang'
import { findLiuyaoDayPo } from '../games/liuyao/dayPo'
import { findLiuyaoDayBanHe } from '../games/liuyao/dayBanHe'
import { findLiuyaoDayHai } from '../games/liuyao/dayHai'
import { findLiuyaoDayXing } from '../games/liuyao/dayXing'
import { findLiuyaoMonthXing } from '../games/liuyao/monthXing'
import { findLiuyaoMonthHai } from '../games/liuyao/monthHai'
import { findLiuyaoHuaJinTui } from '../games/liuyao/huaJinTui'
import { findLiuyaoMonthBanHe } from '../games/liuyao/monthBanHe'
import { findLiuyaoMonthPo } from '../games/liuyao/monthPo'
import { findLiuyaoSanHe } from '../games/liuyao/sanHe'
import { hasValidLineRelationItems } from '../games/liuyao/lineRelationItems'
import { hasValidSixRelationStrings } from '../games/liuyao/sixRelations'
import { hasValidSixSpiritStrings } from '../games/liuyao/sixSpirits'
import { findLiuyaoWorldResponseRelation } from '../games/liuyao/worldResponseRelation'
import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import type { KnowledgeTopicSection } from './baziKnowledgeTypes'
import { formatFollowUpKnowledgeHintBody, formatFollowUpMisreadingSuffix } from './followUpMisreadingHint'
import { withKnowledgeUsageBoundary, type KnowledgeUsageMode } from './knowledgeUsageBoundary'
import { readSubstantialChartString, readYaoBranches } from '../games/shared/chartString'

type PromptTopic = {
  id: string
  title: string
  sections: KnowledgeTopicSection[]
}

const toPromptTopic = (id: string, raw: string): PromptTopic => {
  const parsed = parseBaziKnowledgeTopic(raw, { domain: 'liuyao', slug: id.replace('liuyao.', '') })
  return {
    id,
    title: parsed.normalizedFrontmatter.title,
    sections: parsed.sections,
  }
}

const promptTopics = [
  toPromptTopic('liuyao.world-response-use-god', worldResponseUseGodRaw),
  toPromptTopic('liuyao.moving-day-relations', movingDayRelationsRaw),
  toPromptTopic('liuyao.six-relations-spirits', sixRelationsSpiritsRaw),
  toPromptTopic('liuyao.yingqi-window', yingqiWindowRaw),
]

const sectionText = (topic: PromptTopic, heading: string): string =>
  topic.sections.find((section) => section.heading === heading)?.content ?? ''

const compact = (text: string): string => text.replace(/\s+/g, ' ').trim()

export const resolveLiuyaoTopicMeta = (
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

/** 与 reportTemplate.readYingQi 对齐：须有实质 primaryWindow + reasons */
const hasValidYingQi = (divinationData: Record<string, unknown>): boolean => {
  if (!isRecord(divinationData.yingQi)) return false
  const { primaryWindow, reasons } = divinationData.yingQi
  if (!readSubstantialChartString(primaryWindow)) return false
  if (!Array.isArray(reasons) || reasons.length === 0) return false
  return reasons.every((item) => Boolean(readSubstantialChartString(item)))
}

/** 空数组或全空白标签 sixRelations/sixSpirits 不算有效六亲六神信号 */
const hasSixRelationsOrSpiritsSignal = (divinationData: Record<string, unknown>): boolean =>
  hasValidSixRelationStrings(divinationData.sixRelations) ||
  hasValidSixSpiritStrings(divinationData.sixSpirits)

const hasMovingSignal = (divinationData: Record<string, unknown>): boolean =>
  (Array.isArray(divinationData.movingLines) && divinationData.movingLines.length > 0) ||
  hasValidLineRelationItems(divinationData.movingRelations) ||
  hasValidLineRelationItems(divinationData.changedRelations)

export const selectLiuyaoKnowledgeTopicIds = (divinationData: unknown): string[] => {
  if (!hasValidLiuyaoChartSignal(divinationData)) return []

  const ids = new Set<string>(['liuyao.world-response-use-god'])

  if (!isRecord(divinationData)) return [...ids]

  if (hasSixRelationsOrSpiritsSignal(divinationData)) {
    ids.add('liuyao.six-relations-spirits')
  }
  if (hasMovingSignal(divinationData)) {
    ids.add('liuyao.moving-day-relations')
  }
  if (hasValidYingQi(divinationData)) {
    ids.add('liuyao.yingqi-window')
  }

  return [...ids]
}

export const buildLiuyaoKnowledgePromptContext = (
  divinationData: unknown = {},
  mode: KnowledgeUsageMode = 'consultation',
): string => {
  if (!hasValidLiuyaoChartSignal(divinationData)) return ''

  const selectedIds = new Set(selectLiuyaoKnowledgeTopicIds(divinationData))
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

  return topics ? withKnowledgeUsageBoundary(`六爻知识依据（结构化主题，非 RAG）：\n${topics}`, mode) : ''
}

/** 按盘面信号挑最相关主题，避免永远落在数组首项 */
export const pickLiuyaoFollowUpTopicId = (divinationData: unknown = {}): string | null => {
  if (!hasValidLiuyaoChartSignal(divinationData)) return null

  const selected = new Set(selectLiuyaoKnowledgeTopicIds(divinationData))
  if (!isRecord(divinationData)) {
    return selected.has('liuyao.world-response-use-god') ? 'liuyao.world-response-use-god' : [...selected][0] ?? null
  }

  const hasYingQi = hasValidYingQi(divinationData)
  const hasMoving = hasMovingSignal(divinationData)
  const hasUseGod = hasValidUseGodSignal(divinationData.useGod)
  const hasSix = hasSixRelationsOrSpiritsSignal(divinationData)
  const hasWorldResponseRelation = Boolean(
    findLiuyaoWorldResponseRelation({
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
    }),
  )
  const useGod = isRecord(divinationData.useGod) ? divinationData.useGod : null
  const useGodYaoPositions =
    useGod && Array.isArray(useGod.yaoPositions)
      ? useGod.yaoPositions.filter((item): item is number => typeof item === 'number')
      : undefined
  const yaoBranches = readYaoBranches(divinationData.yaoBranches)
  const hasKongWang = Boolean(
    findLiuyaoKongWang({
      dayGanZhi: readSubstantialChartString(divinationData.dayGanZhi),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasMonthPo = Boolean(
    findLiuyaoMonthPo({
      monthBranch: readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasDayPo = Boolean(
    findLiuyaoDayPo({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const changedRelationsForHua = Array.isArray(divinationData.changedRelations)
    ? divinationData.changedRelations.filter(
        (
          item,
        ): item is {
          yaoPosition: number
          originalBranch: string
          changedBranch: string
        } =>
          isRecord(item) &&
          typeof item.yaoPosition === 'number' &&
          typeof item.originalBranch === 'string' &&
          typeof item.changedBranch === 'string',
      )
    : undefined
  const hasHuaJinTui = Boolean(
    findLiuyaoHuaJinTui({
      movingLines: Array.isArray(divinationData.movingLines)
        ? divinationData.movingLines.filter((item): item is number => typeof item === 'number')
        : undefined,
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      changedRelations: changedRelationsForHua,
      useGodYaoPositions,
    }),
  )
  const hasDayHai = Boolean(
    findLiuyaoDayHai({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasMonthHai = Boolean(
    findLiuyaoMonthHai({
      monthBranch: readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasDayXing = Boolean(
    findLiuyaoDayXing({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasMonthXing = Boolean(
    findLiuyaoMonthXing({
      monthBranch: readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasDayBanHe = Boolean(
    findLiuyaoDayBanHe({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasMonthBanHe = Boolean(
    findLiuyaoMonthBanHe({
      monthBranch: readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )
  const hasSanHe = Boolean(
    findLiuyaoSanHe({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      monthBranch: readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches,
      useGodYaoPositions,
    }),
  )

  const priority = [
    ...(hasWorldResponseRelation ||
    hasKongWang ||
    hasMonthPo ||
    hasDayPo ||
    hasHuaJinTui ||
    hasDayHai ||
    hasMonthHai ||
    hasDayXing ||
    hasMonthXing ||
    hasSanHe ||
    hasDayBanHe ||
    hasMonthBanHe
      ? (['liuyao.world-response-use-god'] as const)
      : []),
    ...(hasYingQi ? (['liuyao.yingqi-window'] as const) : []),
    ...(hasMoving ? (['liuyao.moving-day-relations'] as const) : []),
    ...(hasUseGod ? (['liuyao.world-response-use-god'] as const) : []),
    ...(hasSix ? (['liuyao.six-relations-spirits'] as const) : []),
    'liuyao.world-response-use-god',
  ]

  return priority.find((id) => selected.has(id)) ?? [...selected][0] ?? null
}

/** 追问用短知识提示（非 RAG；优先类别映射/解释规则，再落输出要求） */
export const buildLiuyaoFollowUpKnowledgeHint = (divinationData: unknown = {}): string => {
  if (!hasValidLiuyaoChartSignal(divinationData)) return ''

  const topicId = pickLiuyaoFollowUpTopicId(divinationData)
  const topic = topicId ? promptTopics.find((item) => item.id === topicId) : undefined
  if (!topic) return ''
  const rules = compact(sectionText(topic, 'Interpretation Rules'))
  const guidance = compact(sectionText(topic, 'Output Guidance'))
  const record = isRecord(divinationData) ? divinationData : null
  const yaoBranches = record ? readYaoBranches(record.yaoBranches) : undefined
  const useGod = record && isRecord(record.useGod) ? record.useGod : null
  const useGodYaoPositions =
    useGod && Array.isArray(useGod.yaoPositions)
      ? useGod.yaoPositions.filter((item): item is number => typeof item === 'number')
      : undefined
  const worldResponseRelation =
    record &&
    findLiuyaoWorldResponseRelation({
      worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
      responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
      yaoBranches,
    })
  const hasKongWang = Boolean(
    record &&
      findLiuyaoKongWang({
        dayGanZhi: readSubstantialChartString(record.dayGanZhi),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasMonthPo = Boolean(
    record &&
      findLiuyaoMonthPo({
        monthBranch: readSubstantialChartString(record.monthBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasDayPo = Boolean(
    record &&
      findLiuyaoDayPo({
        dayBranch: readSubstantialChartString(record.dayBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const changedRelationsForHua =
    record && Array.isArray(record.changedRelations)
      ? record.changedRelations.filter(
          (
            item,
          ): item is {
            yaoPosition: number
            originalBranch: string
            changedBranch: string
          } =>
            isRecord(item) &&
            typeof item.yaoPosition === 'number' &&
            typeof item.originalBranch === 'string' &&
            typeof item.changedBranch === 'string',
        )
      : undefined
  const huaJinTui =
    record &&
    findLiuyaoHuaJinTui({
      movingLines: Array.isArray(record.movingLines)
        ? record.movingLines.filter((item): item is number => typeof item === 'number')
        : undefined,
      worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
      responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
      yaoBranches,
      changedRelations: changedRelationsForHua,
      useGodYaoPositions,
    })
  const hasHuaJinTui = Boolean(huaJinTui)
  const hasDayHai = Boolean(
    record &&
      findLiuyaoDayHai({
        dayBranch: readSubstantialChartString(record.dayBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasMonthHai = Boolean(
    record &&
      findLiuyaoMonthHai({
        monthBranch: readSubstantialChartString(record.monthBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasDayXing = Boolean(
    record &&
      findLiuyaoDayXing({
        dayBranch: readSubstantialChartString(record.dayBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasMonthXing = Boolean(
    record &&
      findLiuyaoMonthXing({
        monthBranch: readSubstantialChartString(record.monthBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasDayBanHe = Boolean(
    record &&
      findLiuyaoDayBanHe({
        dayBranch: readSubstantialChartString(record.dayBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasMonthBanHe = Boolean(
    record &&
      findLiuyaoMonthBanHe({
        monthBranch: readSubstantialChartString(record.monthBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const hasSanHe = Boolean(
    record &&
      findLiuyaoSanHe({
        dayBranch: readSubstantialChartString(record.dayBranch),
        monthBranch: readSubstantialChartString(record.monthBranch),
        worldYao: typeof record.worldYao === 'number' ? record.worldYao : undefined,
        responseYao: typeof record.responseYao === 'number' ? record.responseYao : undefined,
        yaoBranches,
        useGodYaoPositions,
      }),
  )
  const preferredBullet =
    rules
      .split(/(?=-\s)/)
      .map((item) => item.trim())
      .find((item) =>
        hasHuaJinTui
          ? huaJinTui?.kind === '化退'
            ? item.includes('化退')
            : item.includes('化进')
          : hasDayPo
            ? item.includes('日破')
            : hasMonthPo
              ? item.includes('月破')
              : hasDayHai
                ? item.includes('日害')
                : hasMonthHai
                  ? item.includes('月害')
                  : hasDayXing
                    ? item.includes('日刑')
                    : hasMonthXing
                      ? item.includes('月刑')
                      : hasSanHe
                        ? item.includes('三合') && !item.includes('半合')
                        : hasDayBanHe
                          ? item.includes('日半合')
                          : hasMonthBanHe
                            ? item.includes('月半合')
                            : hasKongWang
                              ? item.includes('空亡')
                              : worldResponseRelation
                                ? worldResponseRelation.kind === '六害'
                                  ? item.includes('六害')
                                  : worldResponseRelation.kind === '相刑'
                                    ? item.includes('相刑')
                                    : worldResponseRelation.kind === '六冲'
                                      ? item.includes('六冲')
                                      : item.includes('六合')
                                : item.includes('同六亲消歧') ||
                                  item.includes('类别映射') ||
                                  item.includes('家庭/房产') ||
                                  item.includes('财运/感情') ||
                                  item.includes('不得凭印象'),
      ) ?? ''
  const source = preferredBullet || rules || guidance
  if (!source) return ''
  const mis = formatFollowUpMisreadingSuffix(sectionText(topic, 'Common Misreadings'))
  return formatFollowUpKnowledgeHintBody(topic.title, source, mis)
}
