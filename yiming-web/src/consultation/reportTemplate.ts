import {
  dreamCategoryGloss,
  palmistryCategoryGloss,
  tenGodRoleGloss,
  getUseGodRelationGloss,
  usefulDoorGloss,
} from './categoryGloss'
import {
  categoryAvoid,
  categoryCurrentState,
  categoryFollowUps,
  categoryHiddenFactors,
  categoryImmediate,
  categoryObstacle,
  categoryOpportunity,
  categoryRiskWarnings,
  categoryShortTerm,
  categoryTimeline,
} from './categoryActionPlan'
import { pickBaziFollowUpTopicId } from '../knowledge/baziPromptContext'
import { formatKnowledgeBasisSignal } from '../knowledge/knowledgeTopicLabel'
import { buildKnowledgeReferences } from '../knowledge/knowledgeReferences'
import { pickLiuyaoFollowUpTopicId } from '../knowledge/liuyaoPromptContext'
import { pickPalmistryFollowUpTopicId } from '../knowledge/palmistryPromptContext'
import { pickQimenFollowUpTopicId } from '../knowledge/qimenPromptContext'
import { readPalmistryLineText } from '../games/palmistry/mainLineAnchor'
import { readDreamKeywords, readFirstDreamCategoryName } from '../games/zhougong/dreamAnchor'
import { pickZhougongFollowUpTopicId } from '../knowledge/zhougongPromptContext'
import { findBaziDayHourRelation } from '../games/bazi/engine/dayHourRelation'
import { findBaziDayMonthRelation } from '../games/bazi/engine/dayMonthRelation'
import { findBaziDayYearRelation } from '../games/bazi/engine/dayYearRelation'
import { findBaziMonthHourRelation } from '../games/bazi/engine/monthHourRelation'
import { findBaziYearMonthRelation } from '../games/bazi/engine/yearMonthRelation'
import { findBaziYearHourRelation } from '../games/bazi/engine/yearHourRelation'
import { baziKongWangPillarLabel, findBaziKongWang } from '../games/bazi/engine/kongWang'
import { readMonthTenGod } from '../games/bazi/engine/tenGods'
import {
  hasValidDayMasterStrengthSignal,
  readDayMasterStrengthEvidence,
  readDayMasterStrengthLabel,
} from '../games/bazi/engine/dayMasterStrength'
import { readDayMasterStem } from '../games/bazi/engine/dayMasterStem'
import { hasValidDayMasterRootsSignal } from '../games/bazi/engine/dayMasterRoots'
import { readDayNaYin } from '../games/bazi/engine/naYin'
import {
  readQimenDutyChief,
  readQimenDutyDoor,
  readQimenZhiFuPalace,
  readQimenZhiShiPalace,
} from '../games/qimen/dutyAnchor'
import { readQimenBureauLabel } from '../games/qimen/bureauAnchor'
import { readQimenUsefulGod } from '../games/qimen/usefulGod'
import { readMonthTwelveStage } from '../games/bazi/engine/twelveStages'
import { findLiuyaoKongWang } from '../games/liuyao/kongWang'
import { findLiuyaoDayPo } from '../games/liuyao/dayPo'
import { findLiuyaoDayBanHe } from '../games/liuyao/dayBanHe'
import { findLiuyaoHuaJinTui } from '../games/liuyao/huaJinTui'
import { findLiuyaoMonthBanHe } from '../games/liuyao/monthBanHe'
import { findLiuyaoMonthPo } from '../games/liuyao/monthPo'
import { findLiuyaoDayHai } from '../games/liuyao/dayHai'
import { findLiuyaoDayXing } from '../games/liuyao/dayXing'
import { findLiuyaoMonthXing } from '../games/liuyao/monthXing'
import { findLiuyaoMonthHai } from '../games/liuyao/monthHai'
import { findLiuyaoSanHe } from '../games/liuyao/sanHe'
import { firstLineRelationLabel } from '../games/liuyao/lineRelationItems'
import { hasValidSixRelationStrings } from '../games/liuyao/sixRelations'
import { hasValidSixSpiritStrings } from '../games/liuyao/sixSpirits'
import { hasValidUseGodSignal } from '../games/liuyao/useGod'
import { findLiuyaoWorldResponseRelation } from '../games/liuyao/worldResponseRelation'
import { hasSubstantialChartText, readSubstantialChartString, readYaoBranches, readNamedPillarBranch, readNamedDayGanZhi } from '../games/shared/chartString'
import {
  findQimenDoorPressure,
  findQimenFanYinPalace,
  findQimenFuYinPalace,
  formatQimenFanYinLabel,
  formatQimenPalaceLabel,
  findQimenHourKongWang,
  findQimenJiXing,
  findQimenRuMu,
  findQimenStarPressure,
  toQimenPalaceLites,
} from '../games/qimen/yinYangPattern'
import { hasBaziSkippedReason, readBaziSkippedReason } from '../games/bazi/chartAnchor'
import { hasValidConsultationChartSignal } from './chartSignalGate'
import { isKnowledgeBasisSignal, isBlankProgramSignalShell, sanitizeDisplayProse } from './programSignals'
import type { ConsultationCategory, ConsultationIntake, ConsultationMethod, ConsultationReport } from './types'

export const LOCKED_REPORT_SECTIONS = Object.freeze(['完整术数依据', '风险提醒', '行动建议', '时间窗口', '追问建议'] as const)

const METHOD_LABELS: Record<ConsultationMethod, string> = {
  liuyao: '六爻占问',
  qimen: '奇门决策',
  bazi: '八字命盘',
  zhougong: '周公解梦',
  palmistry: '手相分析',
}

const CATEGORY_LABELS: Record<ConsultationIntake['category'], string> = {
  relationship: '感情关系',
  career: '事业发展',
  wealth: '财富规划',
  family: '家庭事务',
  fortune: '综合运势',
  dream: '梦境解析',
}

export const methodLabel = (method: ConsultationMethod): string => METHOD_LABELS[method]

export const categoryLabel = (category: ConsultationIntake['category']): string => CATEGORY_LABELS[category]

export const categoryLabelOrNull = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  if (!(value in CATEGORY_LABELS)) return null
  return CATEGORY_LABELS[value as ConsultationIntake['category']]
}

/** 由中文标签反查方法（云端/分享等） */
export const methodFromLabel = (label: unknown): ConsultationMethod | null => {
  const trimmed = readSubstantialChartString(label)
  if (!trimmed) return null
  const entry = (Object.entries(METHOD_LABELS) as Array<[ConsultationMethod, string]>).find(
    ([, text]) => text === trimmed,
  )
  if (entry) return entry[0]
  if (trimmed.includes('解梦')) return 'zhougong'
  if (trimmed.includes('手相')) return 'palmistry'
  if (trimmed.includes('六爻')) return 'liuyao'
  if (trimmed.includes('奇门')) return 'qimen'
  if (trimmed.includes('八字')) return 'bazi'
  return null
}

/** 将未知值收窄为合法方法（slug 或中文标签） */
export const asConsultationMethod = (value: unknown): ConsultationMethod | null => {
  if (typeof value !== 'string') return null
  if (value in METHOD_LABELS) return value as ConsultationMethod
  return methodFromLabel(value)
}

export const methodLabelOrNull = (value: unknown): string | null => {
  const method = asConsultationMethod(value)
  return method ? METHOD_LABELS[method] : null
}

/**
 * 云端/本机方法展示：slug → 中文；已是中文标签则保留；否则回退原文。
 */
export const displayMethodLabel = (value: unknown, fallback = '未知方法'): string => {
  const trimmed = readSubstantialChartString(value)
  if (!trimmed) return fallback
  const fromSlug = methodLabelOrNull(trimmed)
  if (fromSlug) return fromSlug
  const knownLabel = (Object.values(METHOD_LABELS) as string[]).includes(trimmed)
  return knownLabel || hasSubstantialChartText(trimmed) ? trimmed : fallback
}

/** 将未知值收窄为合法议题类别（云端记录/偏好等） */
export const asConsultationCategory = (value: unknown): ConsultationCategory | null => {
  if (typeof value !== 'string') return null
  if (!(value in CATEGORY_LABELS)) return null
  return value as ConsultationCategory
}

/** 由中文标签反查议题类别（分享快照等） */
export const categoryFromLabel = (label: unknown): ConsultationCategory | null => {
  const trimmed = readSubstantialChartString(label)
  if (!trimmed) return null
  const entry = (Object.entries(CATEGORY_LABELS) as Array<[ConsultationCategory, string]>).find(
    ([, text]) => text === trimmed,
  )
  return entry?.[0] ?? null
}

/** 解梦 fortune 字段 → 醒后情绪底色（非吉凶预言） */
export const dreamFortuneToneLabel = (fortune: unknown): string | null => {
  if (fortune === 'great') return '情绪偏积极'
  if (fortune === 'good') return '情绪偏稳'
  if (fortune === 'neutral') return '情绪中性'
  if (fortune === 'bad') return '情绪偏紧绷'
  if (fortune === 'terrible') return '压力感偏高'
  return null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const readYingQi = (
  divinationData: unknown,
): { primaryWindow: string; reasons: string[] } | null => {
  if (!isRecord(divinationData) || !isRecord(divinationData.yingQi)) return null
  const { primaryWindow, reasons } = divinationData.yingQi
  const window = readSubstantialChartString(primaryWindow)
  if (!window) return null
  if (!Array.isArray(reasons) || reasons.length === 0) return null
  const cleanedReasons = reasons
    .map((item) => readSubstantialChartString(item))
    .filter((item): item is string => Boolean(item))
  if (cleanedReasons.length === 0 || cleanedReasons.length !== reasons.length) return null
  return {
    primaryWindow: window,
    reasons: cleanedReasons,
  }
}

const readUseGod = (
  divinationData: unknown,
): { relation: string; yaoPositions: number[]; note?: string } | null => {
  if (!isRecord(divinationData) || !hasValidUseGodSignal(divinationData.useGod)) return null
  const { relation, yaoPositions, note } = divinationData.useGod as {
    relation: string
    yaoPositions: number[]
    note?: string
  }
  const cleanedRelation = readSubstantialChartString(relation)
  if (!cleanedRelation) return null
  return {
    relation: cleanedRelation,
    yaoPositions,
    ...(readSubstantialChartString(note)
      ? { note: readSubstantialChartString(note)! }
      : {}),
  }
}

const readDayMasterStrength = (
  divinationData: unknown,
): { label: string; evidence: string[] } | null => {
  if (!isRecord(divinationData) || !hasValidDayMasterStrengthSignal(divinationData.dayMasterStrength)) {
    return null
  }
  const label = readDayMasterStrengthLabel(divinationData.dayMasterStrength)
  if (!label) return null
  return { label, evidence: readDayMasterStrengthEvidence(divinationData.dayMasterStrength) }
}

const buildProgramCoreSignals = (
  method: ConsultationMethod,
  label: string,
  divinationData: unknown,
  category?: ConsultationCategory,
): { signals: string[]; explanationSuffix: string; knowledgeTopicId: string | null } => {
  const signals: string[] = [label]
  const clues: string[] = []

  if (method === 'liuyao') {
    const useGod = readUseGod(divinationData)
    const yingQi = readYingQi(divinationData)
    if (useGod) {
      const positions = useGod.yaoPositions.map((position) => `${position}爻`).join('、')
      signals.push(`用神：${useGod.relation}（${positions}）`)
      clues.push(
        `程序用神取${useGod.relation}（${getUseGodRelationGloss(useGod.relation, category)}），落在${positions}。${readSubstantialChartString(useGod.note) ?? ''}`.trim(),
      )
    }
    if (yingQi) {
      signals.push(`应期窗口：${yingQi.primaryWindow}`)
      if (yingQi.reasons[0]) clues.push(`程序应期线索：${yingQi.reasons[0]}`)
    }
    if (isRecord(divinationData)) {
      const firstChanged = firstLineRelationLabel(divinationData.changedRelations)
      if (firstChanged) {
        signals.push(`变爻：${firstChanged}`)
        clues.push(`程序变爻关系：${firstChanged}（先看变化是否落到用神，再谈推进）。`)
      }
      const firstMoving = firstLineRelationLabel(divinationData.movingRelations)
      if (firstMoving) {
        signals.push(`动爻日辰：${firstMoving}`)
        clues.push(`程序动爻日辰：${firstMoving}（短期外部条件参照，不宜硬推或空等）。`)
      }
      const sixRelations = Array.isArray(divinationData.sixRelations)
        ? divinationData.sixRelations
        : null
      if (sixRelations && hasValidSixRelationStrings(sixRelations)) {
        const readYaoRelation = (yao: unknown): string | null => {
          if (typeof yao !== 'number' || yao < 1 || yao > 6) return null
          return readSubstantialChartString(sixRelations[yao - 1]) ?? null
        }
        const worldRelation = readYaoRelation(divinationData.worldYao)
        const responseRelation = readYaoRelation(divinationData.responseYao)
        const firstRelation = readSubstantialChartString(sixRelations[0]) ?? null
        if (worldRelation && responseRelation) {
          signals.push(`六亲：世${worldRelation}·应${responseRelation}`)
          clues.push(
            `程序六亲：世爻${worldRelation}、应爻${responseRelation}，已由日辰推导；解释须绑定爻位，不得改排。`,
          )
        } else if (worldRelation) {
          signals.push(`六亲：世爻${worldRelation}`)
          clues.push(`程序六亲：世爻为${worldRelation}，已由日辰推导；解释须绑定爻位，不得改排。`)
        } else if (firstRelation) {
          signals.push(`六亲：初爻${firstRelation}`)
          clues.push(`程序六亲初爻为${firstRelation}，已由日辰推导；解释须绑定爻位，不得改排。`)
        }
      }
      const sixSpirits = Array.isArray(divinationData.sixSpirits) ? divinationData.sixSpirits : null
      if (sixSpirits && hasValidSixSpiritStrings(sixSpirits)) {
        const firstSpirit = sixSpirits
          .map((item) => readSubstantialChartString(item))
          .find((item): item is string => Boolean(item))
        if (firstSpirit) {
          signals.push(`六神：初爻${firstSpirit}`)
          clues.push(
            `程序六神初爻为${firstSpirit}，已按日干排布；只作气氛辅助，不可压过用神与世应。`,
          )
        }
      }
      const worldResponseRelation = findLiuyaoWorldResponseRelation({
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
      })
      if (worldResponseRelation) {
        signals.push(
          `世应${worldResponseRelation.kind}：世${worldResponseRelation.worldBranch}应${worldResponseRelation.responseBranch}`,
        )
        clues.push(
          worldResponseRelation.kind === '六冲'
            ? `程序世应六冲：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相冲，互动易顶牛，先降压对齐再试探。`
            : worldResponseRelation.kind === '六害'
              ? `程序世应六害：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相害，互动易暗耗牵制，先降压对齐再试探。`
              : worldResponseRelation.kind === '相刑'
                ? `程序世应相刑：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相刑，互动易别扭耗力，先降压对齐再试探。`
                : `程序世应六合：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相合，互动易同频，先小范围确认再加码。`,
        )
      }
      const kongWang = findLiuyaoKongWang({
        dayGanZhi: readSubstantialChartString(divinationData.dayGanZhi),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (kongWang) {
        signals.push(
          `空亡：${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}（${kongWang.xunShou}旬）`,
        )
        clues.push(
          `程序空亡象：${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}落${kongWang.xunShou}旬空，试探力偏虚，先验证再加压。`,
        )
      }
      const monthPo = findLiuyaoMonthPo({
        monthBranch:
          readSubstantialChartString(divinationData.monthBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (monthPo) {
        signals.push(
          `月破：${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月${monthPo.monthBranch}冲`,
        )
        clues.push(
          `程序月破象：${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月建${monthPo.monthBranch}冲，关键爻易受月令冲击，先稳住再加压。`,
        )
      }
      const dayPo = findLiuyaoDayPo({
        dayBranch: readSubstantialChartString(divinationData.dayBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (dayPo) {
        signals.push(
          `日破：${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日${dayPo.dayBranch}冲`,
        )
        clues.push(
          `程序日破象：${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日辰${dayPo.dayBranch}冲，关键爻当日易受冲击，先稳住再加压。`,
        )
      }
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
      const huaJinTui = findLiuyaoHuaJinTui({
        movingLines: Array.isArray(divinationData.movingLines)
          ? divinationData.movingLines.filter((item): item is number => typeof item === 'number')
          : undefined,
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        changedRelations: changedRelationsForHua,
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (huaJinTui) {
        signals.push(
          `${huaJinTui.kind}：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}`,
        )
        clues.push(
          huaJinTui.kind === '化进'
            ? `程序化进象：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}化${huaJinTui.changedBranch}，趋势偏增强，可小步加压验证。`
            : `程序化退象：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}化${huaJinTui.changedBranch}，趋势偏减弱，先稳住再加压。`,
        )
      }

      const dayHai = findLiuyaoDayHai({
        dayBranch: readSubstantialChartString(divinationData.dayBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (dayHai) {
        signals.push(
          `日害：${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日${dayHai.dayBranch}害`,
        )
        clues.push(
          `程序日害象：${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日辰${dayHai.dayBranch}六害，互动易暗耗牵制，先降压对齐再试探。`,
        )
      }


      const monthHai = findLiuyaoMonthHai({
        monthBranch:
          readSubstantialChartString(divinationData.monthBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (monthHai) {
        signals.push(
          `月害：${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月${monthHai.monthBranch}害`,
        )
        clues.push(
          `程序月害象：${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月建${monthHai.monthBranch}六害，互动易暗耗牵制，先降压对齐再试探。`,
        )
      }


      const dayXing = findLiuyaoDayXing({
        dayBranch: readSubstantialChartString(divinationData.dayBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (dayXing) {
        signals.push(
          `日刑：${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日${dayXing.dayBranch}刑`,
        )
        clues.push(
          `程序日刑象：${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日辰${dayXing.dayBranch}相刑，互动易别扭耗力，先降压对齐再试探。`,
        )
      }


      const monthXing = findLiuyaoMonthXing({
        monthBranch:
          readSubstantialChartString(divinationData.monthBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (monthXing) {
        signals.push(
          `月刑：${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月${monthXing.monthBranch}刑`,
        )
        clues.push(
          `程序月刑象：${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月建${monthXing.monthBranch}相刑，互动易别扭耗力，先降压对齐再试探。`,
        )
      }

      const sanHe = findLiuyaoSanHe({
        dayBranch: readSubstantialChartString(divinationData.dayBranch),
        monthBranch:
          readSubstantialChartString(divinationData.monthBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (sanHe) {
        signals.push(
          `三合：${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}·日${sanHe.dayBranch}·月${sanHe.monthBranch}成${sanHe.label}`,
        )
        clues.push(
          `程序三合象：${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}与日辰${sanHe.dayBranch}、月建${sanHe.monthBranch}成${sanHe.label}，力量易成局呼应，先小范围确认再加码。`,
        )
      }
      const dayBanHe = findLiuyaoDayBanHe({
        dayBranch: readSubstantialChartString(divinationData.dayBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (dayBanHe) {
        signals.push(
          `日半合：${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日${dayBanHe.dayBranch}半合`,
        )
        clues.push(
          `程序日半合象：${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日辰${dayBanHe.dayBranch}半合，互动易半合呼应，先小范围确认再加码。`,
        )
      }
      const monthBanHe = findLiuyaoMonthBanHe({
        monthBranch:
          readSubstantialChartString(divinationData.monthBranch),
        worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
        responseYao:
          typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
        yaoBranches: readYaoBranches(divinationData.yaoBranches),
        useGodYaoPositions: useGod?.yaoPositions,
      })
      if (monthBanHe) {
        signals.push(
          `月半合：${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月${monthBanHe.monthBranch}半合`,
        )
        clues.push(
          `程序月半合象：${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月建${monthBanHe.monthBranch}半合，互动易半合呼应，先小范围确认再加码。`,
        )
      }
    }
  }

  if (method === 'qimen') {
    const usefulGod = isRecord(divinationData) ? readQimenUsefulGod(divinationData.usefulGod) : null
    if (usefulGod) {
      signals.push(`用神宫：${usefulGod.palacePosition}宫（${usefulGod.direction}）`)
      clues.push(
        `程序用神宫启发式：${usefulGod.relationHint}在${usefulGod.palacePosition}宫（${usefulGod.direction}；${usefulDoorGloss(usefulGod.relationHint, category)}）。`,
      )
    }
    if (isRecord(divinationData)) {
      const dutyDoor = readQimenDutyDoor(divinationData.dutyDoor)
      const dutyChief = readQimenDutyChief(divinationData.dutyChief)
      const zhiShiPalace = readQimenZhiShiPalace(divinationData.zhiShiPalace)
      const zhiFuPalace = readQimenZhiFuPalace(divinationData.zhiFuPalace)
      if (dutyDoor) {
        signals.push(
          zhiShiPalace != null ? `值使门：${dutyDoor}（${zhiShiPalace}宫）` : `值使门：${dutyDoor}`,
        )
        clues.push(
          zhiShiPalace != null
            ? `程序值使门：${dutyDoor}落${zhiShiPalace}宫（行动门象入口，先小范围试探）。`
            : `程序值使门：${dutyDoor}（行动门象入口，先小范围试探）。`,
        )
      } else if (zhiShiPalace != null) {
        signals.push(`值使落宫：${zhiShiPalace}宫`)
        clues.push(`程序值使落宫：${zhiShiPalace}宫（行动门象落点，先核对入口再加压）。`)
      }
      if (dutyChief) {
        signals.push(
          zhiFuPalace != null ? `值符星：${dutyChief}（${zhiFuPalace}宫）` : `值符星：${dutyChief}`,
        )
        clues.push(
          zhiFuPalace != null
            ? `程序值符星：${dutyChief}落${zhiFuPalace}宫（策略锚点，勿单独定吉凶）。`
            : `程序值符星：${dutyChief}（策略锚点，勿单独定吉凶）。`,
        )
      } else if (zhiFuPalace != null) {
        signals.push(`值符落宫：${zhiFuPalace}宫`)
        clues.push(`程序值符落宫：${zhiFuPalace}宫（策略锚点落点，勿单独定吉凶）。`)
      }
      const bureauLabel = readQimenBureauLabel(divinationData)
      if (bureauLabel) {
        signals.push(`局数：${bureauLabel}`)
        clues.push(`程序局数：${bureauLabel}（结构起点，不单独当吉凶）。`)
      }
      if (Array.isArray(divinationData.palaces)) {
        const palaceLites = toQimenPalaceLites(divinationData.palaces)
        const fuYin = findQimenFuYinPalace(palaceLites)
        const fuYinLabel = fuYin ? formatQimenPalaceLabel(fuYin) : null
        if (fuYinLabel) {
          signals.push(`伏吟：${fuYinLabel}天地盘同干`)
          clues.push(`程序伏吟象：${fuYinLabel}天地盘同干，节奏易原地打转，先换入口再加压。`)
        }
        const fanYin = findQimenFanYinPalace(palaceLites)
        const fanYinLabel = fanYin ? formatQimenFanYinLabel(fanYin) : null
        if (fanYinLabel) {
          signals.push(`反吟：${fanYinLabel}`)
          clues.push(`程序反吟象：${fanYinLabel}，节奏易对冲拉扯，先降压换入口再试探。`)
        }
        const doorPressure = findQimenDoorPressure(palaceLites, {
          dutyDoor: dutyDoor ?? undefined,
          zhiShiPalace: zhiShiPalace ?? undefined,
        })
        if (doorPressure) {
          const palaceName = formatQimenPalaceLabel(doorPressure.palace)
          if (palaceName) {
            signals.push(
              `门迫：${doorPressure.door}临${palaceName}（${doorPressure.doorElement}克${doorPressure.palaceElement}）`,
            )
            clues.push(
              `程序门迫象：${doorPressure.door}临${palaceName}（门克宫），入口受阻感偏强，先放缓加压、换更顺的试探口。`,
            )
          }
        }
        const starPressure = findQimenStarPressure(palaceLites, {
          dutyChief: dutyChief ?? undefined,
          zhiFuPalace: zhiFuPalace ?? undefined,
        })
        if (starPressure) {
          const palaceName = formatQimenPalaceLabel(starPressure.palace)
          if (palaceName) {
            signals.push(
              `星迫：${starPressure.star}临${palaceName}（${starPressure.starElement}克${starPressure.palaceElement}）`,
            )
            clues.push(
              `程序星迫象：${starPressure.star}临${palaceName}（星克宫），策略锚点受阻感偏强，先降压换策略口再小范围试探。`,
            )
          }
        }
        const kongWang = findQimenHourKongWang({
          xunShou: readSubstantialChartString(divinationData.xunShou),
          hourGanZhi: readSubstantialChartString(divinationData.hour),
        })
        if (kongWang) {
          signals.push(`空亡：时支${kongWang.hourBranch}（${kongWang.xunShou}旬）`)
          clues.push(
            `程序空亡象：时支${kongWang.hourBranch}落${kongWang.xunShou}旬空，试探力偏虚，先验证再加压。`,
          )
        }
        const usefulGodRecord = isRecord(divinationData.usefulGod) ? divinationData.usefulGod : null
        const jiXing = findQimenJiXing(palaceLites, {
          usefulGodPalace:
            usefulGodRecord && typeof usefulGodRecord.palacePosition === 'number'
              ? usefulGodRecord.palacePosition
              : undefined,
          zhiShiPalace: zhiShiPalace ?? undefined,
          zhiFuPalace: zhiFuPalace ?? undefined,
        })
        if (jiXing) {
          const palaceName = formatQimenPalaceLabel(jiXing.palace)
          if (palaceName) {
            signals.push(`击刑：${jiXing.stem}临${palaceName}`)
            clues.push(
              `程序击刑象：天盘${jiXing.stem}临${palaceName}，节奏易卡顿受制，先降压换入口再小范围试探。`,
            )
          }
        }
        const ruMu = findQimenRuMu(palaceLites, {
          usefulGodPalace:
            usefulGodRecord && typeof usefulGodRecord.palacePosition === 'number'
              ? usefulGodRecord.palacePosition
              : undefined,
          zhiShiPalace: zhiShiPalace ?? undefined,
          zhiFuPalace: zhiFuPalace ?? undefined,
        })
        if (ruMu) {
          const palaceName = formatQimenPalaceLabel(ruMu.palace)
          if (palaceName) {
            signals.push(`入墓：${ruMu.stem}临${palaceName}`)
            clues.push(
              `程序入墓象：天盘${ruMu.stem}临${palaceName}，力量易被收束，先稳住再小范围试探。`,
            )
          }
        }
      }
    }
  }

  if (method === 'bazi') {
    const skippedReason = readBaziSkippedReason(divinationData)

    if (skippedReason) {
      signals.push('出生信息：待补全')
      clues.push(
        `程序排盘跳过：${sanitizeDisplayProse(skippedReason) || '出生信息不完整'}。请补全性别与公历出生日期后再看八字。`,
      )
    } else {
    const dayMaster = isRecord(divinationData) ? readDayMasterStem(divinationData.dayMaster) : null
    const strength = readDayMasterStrength(divinationData)
    if (dayMaster && strength) {
      signals.push(`日主：${dayMaster}（${strength.label}）`)
      if (strength.evidence[0]) clues.push(`程序强弱证据：${strength.evidence[0]}`)
    } else {
      if (dayMaster) signals.push(`日主：${dayMaster}`)
      if (strength) {
        signals.push(`日主强弱：${strength.label}`)
        if (strength.evidence[0]) clues.push(`程序强弱证据：${strength.evidence[0]}`)
      }
    }

    const currentTime = isRecord(divinationData) && isRecord(divinationData.currentTime)
      ? divinationData.currentTime
      : null
    const currentDaYun = currentTime && isRecord(currentTime.daYun) ? currentTime.daYun : null
    const currentLiuNian = currentTime && isRecord(currentTime.liuNian) ? currentTime.liuNian : null
    const currentTransit = currentTime && isRecord(currentTime.transit) ? currentTime.transit : null
    const daYunFacts = currentTime && isRecord(currentTime.daYunFacts) ? currentTime.daYunFacts : null
    const liuNianFacts = currentTime && isRecord(currentTime.liuNianFacts) ? currentTime.liuNianFacts : null
    const currentYear = currentTime && typeof currentTime.year === 'number' ? currentTime.year : null
    const policyVersion = currentTime && typeof currentTime.policyVersion === 'string'
      ? currentTime.policyVersion
      : null
    const daYunGanZhi = currentDaYun && typeof currentDaYun.ganZhi === 'string'
      ? currentDaYun.ganZhi
      : null
    const liuNianGanZhi = currentLiuNian && typeof currentLiuNian.ganZhi === 'string'
      ? currentLiuNian.ganZhi
      : null
    const daYunTenGod = daYunFacts && typeof daYunFacts.stemTenGod === 'string'
      ? daYunFacts.stemTenGod
      : null
    const liuNianTenGod = liuNianFacts && typeof liuNianFacts.stemTenGod === 'string'
      ? liuNianFacts.stemTenGod
      : null

    if (daYunGanZhi) {
      signals.push(`当前大运：${daYunGanZhi}${daYunTenGod ? `（${daYunTenGod}）` : ''}`)
    }
    if (liuNianGanZhi) {
      signals.push(`当前流年：${currentYear ? `${currentYear}年` : ''}${liuNianGanZhi}${liuNianTenGod ? `（${liuNianTenGod}）` : ''}`)
    }
    if (daYunGanZhi || liuNianGanZhi) {
      const monthTransit = currentTransit && typeof currentTransit.monthGanZhi === 'string' ? currentTransit.monthGanZhi : null
      const dayTransit = currentTransit && typeof currentTransit.dayGanZhi === 'string' ? currentTransit.dayGanZhi : null
      clues.push(
        `程序时间底座：${currentYear ? `${currentYear}年` : '当前'}处于${daYunGanZhi ? `${daYunGanZhi}大运` : '已计算大运'}${liuNianGanZhi ? `、${liuNianGanZhi}流年` : ''}${monthTransit ? `、${monthTransit}月` : ''}${dayTransit ? `、${dayTransit}日` : ''}${policyVersion ? `（${policyVersion}）` : ''}；这是确定性排运结果，模型不得改算。`,
      )
    }

    const pillarLabel = (pillar: string): string =>
      ({ year: '年', month: '月', day: '日', hour: '时' })[pillar] ?? pillar

    const monthTenGod = isRecord(divinationData) ? readMonthTenGod(divinationData.tenGods) : null
    if (monthTenGod) {
      signals.push(`十神：月${monthTenGod}`)
      clues.push(
        `程序十神：月柱为${monthTenGod}（${tenGodRoleGloss(monthTenGod, category)}），以程序派生为准，不得改算。`,
      )
    }

    const roots = isRecord(divinationData) && isRecord(divinationData.dayMasterRoots)
      ? divinationData.dayMasterRoots
      : null
    if (roots && hasValidDayMasterRootsSignal(roots) && typeof roots.hasRoot === 'boolean') {
      const rootSignal = roots.hasRoot
        ? Array.isArray(roots.rootedPillars) && roots.rootedPillars.every((item) => typeof item === 'string')
          ? `通根：通根于${(roots.rootedPillars as string[]).map(pillarLabel).join('、')}`
          : '通根：有根'
        : '通根：日主未见通根'
      signals.push(rootSignal)
      clues.push(
        roots.hasRoot
          ? `程序通根：${rootSignal.replace('通根：', '')}，判断强弱时要计入根气。`
          : '程序通根：日主未见通根，力量偏虚浮，不宜把目标拉得太猛。',
      )
    }

    const monthStage = isRecord(divinationData) ? readMonthTwelveStage(divinationData.twelveStages) : null
    if (monthStage) {
      signals.push(`月令长生：${monthStage}`)
      clues.push(`程序月令十二长生：${monthStage}（阶段气机，不是每日运势）。`)
    }

    const dayNaYin = isRecord(divinationData) ? readDayNaYin(divinationData.naYin) : null
    if (dayNaYin) {
      // 5 条上限时优先日主/十神/通根/月令；纳音至少进线索
      if (signals.length < 5) signals.push(`日柱纳音：${dayNaYin}`)
      clues.push(`程序日柱纳音：${dayNaYin}（气质底色参考，不单独当吉凶）。`)
    }

    if (isRecord(divinationData)) {
      const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
        readNamedPillarBranch(divinationData, pillar)
      const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
      const dayMonthRelation = findBaziDayMonthRelation({
        dayBranch: readPillarBranch('day'),
        monthBranch: readPillarBranch('month'),
      })
      if (dayMonthRelation) {
        signals.push(
          `日月${dayMonthRelation.kind}：日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}`,
        )
        clues.push(
          dayMonthRelation.kind === '六冲'
            ? `程序日月六冲：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相冲，阶段内外易顶牛，先降压对齐再小步调整。`
            : dayMonthRelation.kind === '六害'
              ? `程序日月六害：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相害，阶段内外易暗耗牵制，先降压对齐再小步调整。`
              : dayMonthRelation.kind === '相刑'
                ? `程序日月相刑：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相刑，阶段内外易别扭耗力，先降压对齐再小步调整。`
                : dayMonthRelation.kind === '半合'
                  ? `程序日月半合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}半合，阶段内外易半合呼应，先小范围确认再加码。`
                  : `程序日月六合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相合，阶段内外易同频，先小范围确认再加码。`,
        )
      }
      const dayHourRelation = findBaziDayHourRelation({
        dayBranch: readPillarBranch('day'),
        hourBranch: readPillarBranch('hour'),
      })
      if (dayHourRelation) {
        signals.push(
          `日时${dayHourRelation.kind}：日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}`,
        )
        clues.push(
          dayHourRelation.kind === '六冲'
            ? `程序日时六冲：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相冲，当日内外节奏易顶牛，先降压对齐再小步调整。`
            : dayHourRelation.kind === '六害'
              ? `程序日时六害：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相害，当日内外节奏易暗耗牵制，先降压对齐再小步调整。`
              : dayHourRelation.kind === '相刑'
                ? `程序日时相刑：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相刑，当日内外节奏易别扭耗力，先降压对齐再小步调整。`
                : dayHourRelation.kind === '半合'
                  ? `程序日时半合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}半合，当日内外节奏易半合呼应，先小范围确认再加码。`
                  : `程序日时六合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相合，当日内外节奏易同频，先小范围确认再加码。`,
        )
      }
      const dayYearRelation = findBaziDayYearRelation({
        dayBranch: readPillarBranch('day'),
        yearBranch: readPillarBranch('year'),
      })
      if (dayYearRelation) {
        signals.push(
          `年日${dayYearRelation.kind}：日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}`,
        )
        clues.push(
          dayYearRelation.kind === '六冲'
            ? `程序年日六冲：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相冲，长线内外易顶牛，先降压对齐再小步调整。`
            : dayYearRelation.kind === '六害'
              ? `程序年日六害：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相害，长线内外易暗耗牵制，先降压对齐再小步调整。`
              : dayYearRelation.kind === '相刑'
                ? `程序年日相刑：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相刑，长线内外易别扭耗力，先降压对齐再小步调整。`
                : dayYearRelation.kind === '半合'
                  ? `程序年日半合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}半合，长线内外易半合呼应，先小范围确认再加码。`
                  : `程序年日六合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相合，长线内外易同频，先小范围确认再加码。`,
        )
      }
      const monthHourRelation = findBaziMonthHourRelation({
        monthBranch: readPillarBranch('month'),
        hourBranch: readPillarBranch('hour'),
      })
      if (monthHourRelation) {
        signals.push(
          `月时${monthHourRelation.kind}：月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}`,
        )
        clues.push(
          monthHourRelation.kind === '六冲'
            ? `程序月时六冲：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相冲，落地节奏易顶牛，先降压对齐再小步调整。`
            : monthHourRelation.kind === '六害'
              ? `程序月时六害：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相害，落地节奏易暗耗牵制，先降压对齐再小步调整。`
              : monthHourRelation.kind === '相刑'
                ? `程序月时相刑：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相刑，落地节奏易别扭耗力，先降压对齐再小步调整。`
                : monthHourRelation.kind === '半合'
                  ? `程序月时半合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}半合，落地节奏易半合呼应，先小范围确认再加码。`
                  : `程序月时六合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相合，落地节奏易同频，先小范围确认再加码。`,
        )
      }
      const yearMonthRelation = findBaziYearMonthRelation({
        yearBranch: readPillarBranch('year'),
        monthBranch: readPillarBranch('month'),
      })
      if (yearMonthRelation) {
        signals.push(
          `年月${yearMonthRelation.kind}：年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}`,
        )
        clues.push(
          yearMonthRelation.kind === '六冲'
            ? `程序年月六冲：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相冲，背景与阶段易顶牛，先降压对齐再小步调整。`
            : yearMonthRelation.kind === '六害'
              ? `程序年月六害：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相害，背景与阶段易暗耗牵制，先降压对齐再小步调整。`
              : yearMonthRelation.kind === '相刑'
                ? `程序年月相刑：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相刑，背景与阶段易别扭耗力，先降压对齐再小步调整。`
                : yearMonthRelation.kind === '半合'
                  ? `程序年月半合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}半合，背景与阶段易半合呼应，先小范围确认再加码。`
                  : `程序年月六合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相合，背景与阶段易同频，先小范围确认再加码。`,
        )
      }
      const yearHourRelation = findBaziYearHourRelation({
        yearBranch: readPillarBranch('year'),
        hourBranch: readPillarBranch('hour'),
      })
      if (yearHourRelation) {
        signals.push(
          `年时${yearHourRelation.kind}：年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}`,
        )
        clues.push(
          yearHourRelation.kind === '六冲'
            ? `程序年时六冲：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相冲，背景与落地易顶牛，先降压对齐再小步调整。`
            : yearHourRelation.kind === '六害'
              ? `程序年时六害：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相害，背景与落地易暗耗牵制，先降压对齐再小步调整。`
              : yearHourRelation.kind === '相刑'
                ? `程序年时相刑：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相刑，背景与落地易别扭耗力，先降压对齐再小步调整。`
                : yearHourRelation.kind === '半合'
                  ? `程序年时半合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}半合，背景与落地易半合呼应，先小范围确认再加码。`
                  : `程序年时六合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相合，背景与落地易同频，先小范围确认再加码。`,
        )
      }
      const kongWang = findBaziKongWang({
        dayGanZhi: readDayGanZhi(),
        yearBranch: readPillarBranch('year'),
        monthBranch: readPillarBranch('month'),
        hourBranch: readPillarBranch('hour'),
      })
      if (kongWang) {
        const pillarLabel = baziKongWangPillarLabel(kongWang.pillar)
        signals.push(`空亡：${pillarLabel}支${kongWang.branch}（${kongWang.xunShou}旬）`)
        clues.push(
          `程序空亡象：${pillarLabel}支${kongWang.branch}落${kongWang.xunShou}旬空，试探力偏虚，先验证再加压。`,
        )
      }
    }
    }
  }

  if (method === 'zhougong' && isRecord(divinationData)) {
    const keywords = readDreamKeywords(divinationData.keywords)
    const firstCategory = readFirstDreamCategoryName(divinationData.categories)
    const fortuneTone = dreamFortuneToneLabel(divinationData.fortune)
    if (keywords[0]) signals.push(`核心意象：${keywords.slice(0, 2).join('、')}`)
    if (firstCategory) signals.push(`梦境主题：${firstCategory}`)
    // 情绪底色只作附属信号，单独不足以构成程序梦象摘要
    if ((keywords[0] || firstCategory) && fortuneTone) signals.push(`情绪底色：${fortuneTone}`)
    if (keywords[0] || firstCategory) {
      clues.push(
        `程序梦象摘要：${firstCategory ? `${firstCategory}·` : ''}${keywords.slice(0, 2).join('、') || '反复意象'}${fortuneTone ? `·${fortuneTone}` : ''}（象征提醒，非预言；禁止恐吓式断语）。`,
      )
    }
  }

  if (method === 'palmistry' && isRecord(divinationData)) {
    const lineSummary = readPalmistryLineText(divinationData.lineSummary)
    const lifeLine = readPalmistryLineText(divinationData.lifeLine)
    const headLine = readPalmistryLineText(divinationData.headLine)
    const heartLine = readPalmistryLineText(divinationData.heartLine)
    if (lineSummary) signals.push(`掌纹整体：${lineSummary.slice(0, 18)}`)
    if (lifeLine) signals.push(`生命线：${lifeLine.slice(0, 18)}`)
    if (headLine) signals.push(`智慧线：${headLine.slice(0, 18)}`)
    if (heartLine) signals.push(`感情线：${heartLine.slice(0, 18)}`)
    if (lineSummary || lifeLine || headLine || heartLine) {
      clues.push('程序主线提醒：先看承压、判断与情绪边界，不是医疗诊断。')
    }
  }

  const isBaziSkippedChart = method === 'bazi' && hasBaziSkippedReason(divinationData)
  const hasValidChartSignal = hasValidConsultationChartSignal(method, divinationData)

  if (hasValidChartSignal) {
    if (signals.length === 1) signals.push('问题背景')
    while (signals.length < 3) signals.push('当前时间信息')
  }

  const knowledgeTopicId =
    isBaziSkippedChart || !hasValidChartSignal
      ? null
      : method === 'liuyao'
      ? pickLiuyaoFollowUpTopicId(divinationData)
      : method === 'qimen'
        ? pickQimenFollowUpTopicId(divinationData)
        : method === 'bazi'
          ? pickBaziFollowUpTopicId(divinationData)
          : method === 'zhougong'
            ? pickZhougongFollowUpTopicId(divinationData)
            : method === 'palmistry'
              ? pickPalmistryFollowUpTopicId(divinationData)
              : null
  if (knowledgeTopicId && !signals.some((signal) => isKnowledgeBasisSignal(signal))) {
    const knowledgeSignal = formatKnowledgeBasisSignal(knowledgeTopicId)
    if (signals.length < 5) {
      signals.push(knowledgeSignal)
    } else {
      const fillerIdx = [...signals]
        .map((signal, index) =>
          signal === '问题背景' || signal === '当前时间信息' ? index : -1,
        )
        .filter((index) => index >= 0)
        .pop()
      if (fillerIdx != null) signals[fillerIdx] = knowledgeSignal
    }
  }

  // 伏吟/反吟/门迫/星迫/空亡最多占 1 条，避免挤掉用神宫等操作线索（仍最多 2 条）
  const isPatternClue = (clue: string) =>
    clue.includes('伏吟') ||
    clue.includes('反吟') ||
    clue.includes('门迫') ||
    clue.includes('星迫') ||
    clue.includes('空亡') ||
    clue.includes('击刑') ||
    clue.includes('入墓') ||
    clue.includes('世应六冲') ||
    clue.includes('世应六合') ||
    clue.includes('世应六害') ||
    clue.includes('世应相刑') ||
    clue.includes('日月六冲') ||
    clue.includes('日月六合') ||
    clue.includes('日月六害') ||
    clue.includes('日月相刑') ||
    clue.includes('日月半合') ||
    clue.includes('日时六冲') ||
    clue.includes('日时六合') ||
    clue.includes('日时六害') ||
    clue.includes('日时相刑') ||
    clue.includes('日时半合') ||
    clue.includes('年日六冲') ||
    clue.includes('年日六合') ||
    clue.includes('年日六害') ||
    clue.includes('年日相刑') ||
    clue.includes('年日半合') ||
    clue.includes('月时六冲') ||
    clue.includes('月时六合') ||
    clue.includes('月时六害') ||
    clue.includes('月时相刑') ||
    clue.includes('月时半合') ||
    clue.includes('年月六冲') ||
    clue.includes('年月六合') ||
    clue.includes('年月六害') ||
    clue.includes('年月相刑') ||
    clue.includes('年月半合') ||
    clue.includes('年时六冲') ||
    clue.includes('年时六合') ||
    clue.includes('年时六害') ||
    clue.includes('年时相刑') ||
    clue.includes('年时半合') ||
    clue.includes('月破') ||
    clue.includes('日破') ||
    clue.includes('化进') ||
    clue.includes('化退') ||
    clue.includes('日害') ||
    clue.includes('月害') ||
    clue.includes('日刑') ||
    clue.includes('月刑') ||
    clue.includes('日半合') ||
    clue.includes('月半合') ||
    clue.includes('三合')
  const usableClues = clues.filter(
    (clue) => hasSubstantialChartText(clue) && !isBlankProgramSignalShell(clue),
  )
  const patternClues = usableClues.filter(isPatternClue)
  const otherClues = usableClues.filter((clue) => !isPatternClue(clue))
  return {
    signals: signals.filter((signal) => !isBlankProgramSignalShell(signal)).slice(0, 5),
    explanationSuffix: [...patternClues.slice(0, 1), ...otherClues].slice(0, 2).join(''),
    knowledgeTopicId,
  }
}

const buildTimelineFromYingQi = (
  category: ConsultationIntake['category'],
  yingQi: { primaryWindow: string; reasons: string[] } | null,
): ConsultationReport['timeline'] => {
  const base = categoryTimeline(category)
  const reasonText = yingQi?.reasons[0]
  if (yingQi?.primaryWindow === '7天') {
    return {
      sevenDays: reasonText ?? base.sevenDays,
      thirtyDays: base.thirtyDays,
      ninetyDays: base.ninetyDays,
    }
  }
  if (yingQi?.primaryWindow === '90天') {
    return {
      sevenDays: base.sevenDays,
      thirtyDays: base.thirtyDays,
      ninetyDays: reasonText ?? base.ninetyDays,
    }
  }
  // 默认 / 30天
  return {
    sevenDays: base.sevenDays,
    thirtyDays: reasonText ?? base.thirtyDays,
    ninetyDays: base.ninetyDays,
  }
}

export const buildFallbackReport = (
  intake: ConsultationIntake,
  method: ConsultationMethod,
  divinationData: unknown,
): ConsultationReport => {
  const label = methodLabel(method)
  const categoryLabel = CATEGORY_LABELS[intake.category]
  const yingQi = method === 'liuyao' ? readYingQi(divinationData) : null
  const program = buildProgramCoreSignals(method, label, divinationData, intake.category)
  const baziSkipped = method === 'bazi' ? readBaziSkippedReason(divinationData) ?? null : null
  const hasValidChartSignal = hasValidConsultationChartSignal(method, divinationData)

  const methodAwareConclusion = (() => {
    if (method === 'zhougong') {
      if (!hasValidChartSignal) {
        return `当前${categoryLabel}议题下，梦象信号尚不充分；先把问题落到一件醒后可执行的小事，而不是预言吉凶。`
      }
      return `先抓核心意象与醒后情绪底色（${dreamCategoryGloss(intake.category)}），把梦当作象征提醒与可执行动作，而不是预言吉凶。`
    }
    if (method === 'palmistry') {
      if (!hasValidChartSignal) {
        return `当前${categoryLabel}议题下，尚无实质主线信号；先设可执行边界再观察反馈，而不是医疗诊断或命定宣判。`
      }
      return `先看承压、判断与情绪边界（${palmistryCategoryGloss(intake.category)}），把掌纹主线当作节奏提醒，而不是医疗诊断或命定宣判。`
    }
    if (method === 'liuyao') {
      const useGod = readUseGod(divinationData)
      if (useGod) {
        return `当前${categoryLabel}议题先看用神${useGod.relation}（${getUseGodRelationGloss(useGod.relation, intake.category)}）是否站稳，再决定要不要推进。`
      }
      return `当前${categoryLabel}议题仍有变化空间，适合先稳住节奏，再根据反馈推进。`
    }
    if (method === 'qimen') {
      const usefulGod = isRecord(divinationData) ? readQimenUsefulGod(divinationData.usefulGod) : null
      if (usefulGod) {
        return `当前${categoryLabel}议题先沿${usefulGod.relationHint}入口试探（${usefulDoorGloss(usefulGod.relationHint, intake.category)}），再决定是否加码。`
      }
      return `当前${categoryLabel}议题仍有变化空间，适合先找对入口，再根据反馈推进。`
    }
    if (method === 'bazi') {
      const monthTenGod = isRecord(divinationData) ? readMonthTenGod(divinationData.tenGods) : null
      if (monthTenGod) {
        return `当前${categoryLabel}议题先看月柱十神${monthTenGod}（${tenGodRoleGloss(monthTenGod, intake.category)}）怎么帮你或耗你，再谈加减码。`
      }
      return `当前${categoryLabel}议题仍有变化空间，适合先稳住阶段节奏，再根据反馈推进。`
    }
    return `当前${categoryLabel}议题仍有变化空间，适合先稳住节奏，再根据反馈推进。`
  })()

  return {
    ...(program.knowledgeTopicId
      ? { knowledgeReferences: buildKnowledgeReferences([program.knowledgeTopicId], '程序盘面信号匹配该主题') }
      : {}),
    summary: {
      title: sanitizeDisplayProse(intake.question) || '本次咨询报告',
      conclusion: baziSkipped
        ? '八字盘尚未生成：请先补全性别与公历出生日期，再重新咨询以获得确定性排盘。'
        : methodAwareConclusion,
      confidence: baziSkipped ? '需观察' : '中等',
    },
    divinationBasis: {
      method,
      methodLabel: label,
      coreSignals: program.signals,
      explanation: baziSkipped
        ? `本次选择了${label}，但${baziSkipped}。补全出生信息后，程序会重新生成确定性四柱与派生信号。`
        : `本次以${label}作为分析框架，结合你的问题背景和当前局势，先判断事情所处阶段，再转化为现实建议。${
            program.explanationSuffix
          }`,
    },
    situation: {
      currentState: baziSkipped
        ? '当前缺少可用八字盘面，先把出生信息补齐。'
        : categoryCurrentState(intake.category, categoryLabel),
      hiddenFactors: baziSkipped
        ? ['性别或公历出生日期尚未齐备']
        : categoryHiddenFactors(intake.category),
      opportunity: baziSkipped
        ? '去「我的命理档案」或咨询入口补全出生信息后重问一次。'
        : categoryOpportunity(intake.category),
      obstacle: baziSkipped
        ? '在没有确定性四柱前，不宜把八字结论当作主依据。'
        : categoryObstacle(intake.category),
    },
    riskWarnings: baziSkipped
      ? ['缺少出生信息时，八字解释不可当作排盘事实。', '先补全档案，再做长期节奏判断。']
      : categoryRiskWarnings(intake.category),
    actionPlan: {
      immediate: baziSkipped
        ? ['打开本机档案，补全性别与公历出生日期', '保存后重新发起一次八字相关咨询']
        : categoryImmediate(intake.category),
      shortTerm: baziSkipped
        ? ['确认排盘四柱已生成后，再谈强弱与阶段节奏']
        : categoryShortTerm(intake.category),
      avoid: baziSkipped
        ? ['避免在无盘情况下编造四柱或十神']
        : categoryAvoid(intake.category),
    },
    timeline: buildTimelineFromYingQi(intake.category, yingQi),
    followUpSuggestions: baziSkipped
      ? ['出生信息补全后，这份问题更适合再看一次八字吗？']
      : categoryFollowUps(intake.category),
  }
}
