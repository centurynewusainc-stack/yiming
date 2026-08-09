import { getUseGodRelationGloss } from '../categoryGloss'
import { findLiuyaoKongWang } from '../../games/liuyao/kongWang'
import { findLiuyaoDayPo } from '../../games/liuyao/dayPo'
import { findLiuyaoDayBanHe } from '../../games/liuyao/dayBanHe'
import { findLiuyaoHuaJinTui } from '../../games/liuyao/huaJinTui'
import { findLiuyaoMonthBanHe } from '../../games/liuyao/monthBanHe'
import { findLiuyaoMonthPo } from '../../games/liuyao/monthPo'
import { findLiuyaoDayHai } from '../../games/liuyao/dayHai'
import { findLiuyaoDayXing } from '../../games/liuyao/dayXing'
import { findLiuyaoMonthXing } from '../../games/liuyao/monthXing'
import { findLiuyaoMonthHai } from '../../games/liuyao/monthHai'
import { findLiuyaoSanHe } from '../../games/liuyao/sanHe'
import { findLiuyaoWorldResponseRelation } from '../../games/liuyao/worldResponseRelation'
import { hasValidLineRelationItems } from '../../games/liuyao/lineRelationItems'
import { hasValidSixRelationStrings } from '../../games/liuyao/sixRelations'
import { hasValidSixSpiritStrings } from '../../games/liuyao/sixSpirits'
import { hasValidUseGodSignal } from '../../games/liuyao/useGod'
import { readSubstantialChartString } from '../../games/shared/chartString'
import type { ConsultationCategory, ConsultationMethod, ConsultationReport, ConsultationThread } from '../types'
import {
  createActionLink,
  createResultCard,
  createTimingSection,
  createWhyThisMatters,
  formatLine,
  getCategoryTimingReasons,
  getPrimaryAction,
  isNonEmptyString,
  isRecord,
  isValidLine,
} from './helpers'
import type { LiuyaoSource, SpecializedReportModel } from './types'

const getLiuyaoSource = (value: unknown): LiuyaoSource | null => {
  if (!isRecord(value)) return null

  const {
    originalHexagram,
    changedHexagram,
    movingLines,
    worldYao,
    responseYao,
    dayBranch,
    dayGanZhi,
    monthBranch,
    sixRelations,
    yaoBranches,
    useGod,
    movingRelations,
    yingQi,
    sixSpirits,
    changedRelations,
  } = value

  if (!isRecord(originalHexagram) || !isNonEmptyString(originalHexagram.name)) {
    return null
  }
  if (!Array.isArray(movingLines) || !movingLines.every((item) => typeof item === 'number' && isValidLine(item))) return null
  if (typeof worldYao !== 'number' || !isValidLine(worldYao) || typeof responseYao !== 'number' || !isValidLine(responseYao)) return null
  if (
    changedHexagram !== undefined &&
    changedHexagram !== null &&
    (!isRecord(changedHexagram) || !isNonEmptyString(changedHexagram.name))
  ) {
    return null
  }

  const parsedMovingRelations =
    Array.isArray(movingRelations) && hasValidLineRelationItems(movingRelations)
      ? movingRelations.filter(
          (item): item is { yaoPosition: number; yaoBranch: string; dayBranch: string; relation: string } =>
            isRecord(item) &&
            typeof item.yaoPosition === 'number' &&
            isNonEmptyString(item.yaoBranch) &&
            isNonEmptyString(item.dayBranch) &&
            isNonEmptyString(item.relation),
        )
      : []

  const parsedChangedRelations =
    Array.isArray(changedRelations) && hasValidLineRelationItems(changedRelations)
      ? changedRelations.filter(
          (
            item,
          ): item is {
            yaoPosition: number
            originalBranch: string
            changedBranch: string
            relation: string
          } =>
            isRecord(item) &&
            typeof item.yaoPosition === 'number' &&
            isNonEmptyString(item.originalBranch) &&
            isNonEmptyString(item.changedBranch) &&
            isNonEmptyString(item.relation),
        )
      : []

  const parsedYingQi =
    isRecord(yingQi) &&
    isNonEmptyString(yingQi.method) &&
    isNonEmptyString(yingQi.primaryWindow) &&
    Array.isArray(yingQi.reasons) &&
    yingQi.reasons.every(isNonEmptyString)
      ? {
          method: yingQi.method.trim(),
          primaryWindow: yingQi.primaryWindow.trim(),
          reasons: yingQi.reasons.map((item) => item.trim()),
        }
      : undefined

  return {
    originalHexagram: { name: originalHexagram.name.trim() },
    changedHexagram:
      isRecord(changedHexagram) && isNonEmptyString(changedHexagram.name)
        ? { name: changedHexagram.name.trim() }
        : undefined,
    movingLines,
    worldYao,
    responseYao,
    ...(isNonEmptyString(dayBranch) ? { dayBranch: dayBranch.trim() } : {}),
    ...(isNonEmptyString(dayGanZhi) ? { dayGanZhi: dayGanZhi.trim() } : {}),
    ...(isNonEmptyString(monthBranch) ? { monthBranch: monthBranch.trim() } : {}),
    ...(hasValidSixRelationStrings(sixRelations)
      ? {
          sixRelations: (sixRelations as unknown[]).map(
            (item) => readSubstantialChartString(item) ?? '',
          ),
        }
      : {}),
    ...(Array.isArray(yaoBranches) &&
    yaoBranches.length > 0 &&
    yaoBranches.every(isNonEmptyString)
      ? { yaoBranches: yaoBranches.map((item) => item.trim()) }
      : {}),
    ...(hasValidSixSpiritStrings(sixSpirits)
      ? {
          sixSpirits: (sixSpirits as unknown[]).map(
            (item) => readSubstantialChartString(item) ?? '',
          ),
        }
      : {}),
    ...(hasValidUseGodSignal(useGod)
      ? (() => {
          const noteValue = (useGod as { note?: unknown }).note
          return {
            useGod: {
              relation: String((useGod as { relation: string }).relation).trim(),
              yaoPositions: (useGod as { yaoPositions: number[] }).yaoPositions,
              ...(isNonEmptyString(noteValue) ? { note: noteValue.trim() } : {}),
            },
          }
        })()
      : {}),
    ...(parsedMovingRelations.length > 0 ? { movingRelations: parsedMovingRelations } : {}),
    ...(parsedChangedRelations.length > 0 ? { changedRelations: parsedChangedRelations } : {}),
    ...(parsedYingQi ? { yingQi: parsedYingQi } : {}),
  }
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

const plainFromChangedRelation = (relation: string): string => {
  if (relation === '变爻回头克') return '变爻回头克，白话是：变化本身带着阻力，推进前先留缓冲，别一次性加码。'
  if (relation === '变爻回头生') return '变爻回头生，白话是：变化里仍有支持力量，适合小步验证后再加大投入。'
  if (relation === '变爻比和') return '变爻与原爻比和，白话是：方向未大翻转，先按现有节奏稳着走。'
  if (relation === '原爻克变爻') return '原爻克变爻，白话是：想变的部分还受旧局牵制，先拆阻力再谈结果。'
  if (relation === '原爻生变爻') return '原爻生变爻，白话是：旧局在推着新变化成形，可顺着做一次低风险确认。'
  return '变爻关系提示局势在调整，白话是：先观察变化是否落到现实反馈。'
}

const plainFromMovingRelation = (relation: string): string => {
  if (relation.includes('日辰克动爻')) return '日辰克动爻，白话是：眼下外部条件对变动有压制，不宜硬推，先看阻力是否松动。'
  if (relation.includes('日辰生动爻')) return '日辰生动爻，白话是：外部条件在帮这轮变化发力，适合做一次低风险确认。'
  if (relation.includes('动爻克日辰')) return '动爻克日辰，白话是：主动变动在顶外部节奏，先确认自己扛得住副作用。'
  if (relation.includes('动爻生日辰')) return '动爻生日辰，白话是：你的变动在喂养外部回应，适合观察反馈质量。'
  if (relation.includes('比和')) return '动爻与日辰比和，白话是：内外节奏接近，可按计划小步推进并复盘。'
  return '动爻与日辰有互动，白话是：先看这一轮变化是否带来可验证反馈。'
}

const buildProgramPlainLanguage = (
  source: LiuyaoSource,
  signal: string,
  index: number,
  category?: ConsultationCategory,
): string => {
  if (signal.includes('用神') && source.useGod) {
    return `程序用神取${source.useGod.relation}（${getUseGodRelationGloss(source.useGod.relation, category)}），白话是：先盯${source.useGod.yaoPositions.map(formatLine).join('、')}这处力量是否站稳，再谈要不要推进。`
  }
  if (signal.includes('应期') && source.yingQi) {
    return `程序应期窗口是${source.yingQi.primaryWindow}，白话是：先按这个观察窗口复盘，不要提前把短期波动写成定论。`
  }
  if ((signal.includes('六亲') || signal.includes('六神')) && (source.sixRelations || source.sixSpirits)) {
    const worldRelation = isNonEmptyString(source.sixRelations?.[source.worldYao - 1])
      ? source.sixRelations![source.worldYao - 1]
      : undefined
    const relationHint = worldRelation
      ? `世爻六亲为${worldRelation}（日辰推导）`
      : source.sixRelations
        ? `六亲以日辰推导，关键爻位已程序标定`
        : '六亲待补'
    const firstSpirit = isNonEmptyString(source.sixSpirits?.[0]) ? source.sixSpirits![0] : undefined
    const spiritHint = firstSpirit
      ? `初爻六神${firstSpirit}只作气氛辅助，不可压过用神与世应`
      : source.sixSpirits
        ? '六神只作气氛辅助，不可压过用神与世应'
        : '六神待补'
    return `程序${relationHint}；${spiritHint}。白话是：先认角色与气氛，再决定动作轻重。`
  }

  const changed = source.changedRelations?.[index] ?? source.changedRelations?.[0]
  if (changed && (signal.includes('回头') || signal.includes('变') || index === 1)) {
    return plainFromChangedRelation(changed.relation)
  }

  const moving = source.movingRelations?.[index] ?? source.movingRelations?.[0]
  if (moving && (signal.includes('动') || signal.includes('日辰') || index === 0)) {
    return plainFromMovingRelation(moving.relation)
  }

  if (index === 0 && source.useGod) {
    return `程序用神取${source.useGod.relation}（${getUseGodRelationGloss(source.useGod.relation, category)}），白话是：先稳住与用神相关的核心节奏，再决定下一步。`
  }
  if (index === 1 && source.changedRelations?.[0]) {
    return plainFromChangedRelation(source.changedRelations[0].relation)
  }
  if (index === 2 && source.yingQi) {
    return `程序应期窗口是${source.yingQi.primaryWindow}，白话是：结果更适合按阶段观察，不宜立刻下最终结论。`
  }

  const fallbacks = [
    '说明当前主动推进的力量不足，需要先稳住节奏再判断下一步。',
    '说明外部反馈未稳定，关键条件仍在变化，宜先观察再决定如何推进。',
    '说明结果更适合看节奏变化，不宜立刻下最终结论。',
  ] as const
  return fallbacks[index] ?? fallbacks[2]
}

const buildProgramTranslation = (
  source: LiuyaoSource,
  report: ConsultationReport,
  category?: ConsultationCategory,
): string => {
  const parts: string[] = []
  if (source.useGod) {
    parts.push(
      `先看用神${source.useGod.relation}（${source.useGod.yaoPositions.map(formatLine).join('、')}；${getUseGodRelationGloss(source.useGod.relation, category)}）是否站稳。`,
    )
  }
  if (source.sixRelations || source.sixSpirits) {
    const worldRelation = isNonEmptyString(source.sixRelations?.[source.worldYao - 1])
      ? source.sixRelations![source.worldYao - 1]
      : undefined
    const firstSpirit = isNonEmptyString(source.sixSpirits?.[0]) ? source.sixSpirits![0] : undefined
    const responseRelation = isNonEmptyString(source.sixRelations?.[source.responseYao - 1])
      ? source.sixRelations![source.responseYao - 1]
      : undefined
    parts.push(
      worldRelation || responseRelation || firstSpirit
        ? `六亲定角色${worldRelation || responseRelation ? `（${[worldRelation && `世爻${worldRelation}`, responseRelation && `应爻${responseRelation}`].filter(Boolean).join('、')}）` : ''}、六神定气氛${firstSpirit ? `（初爻${firstSpirit}）` : ''}，白话是：先认清谁在场、场上紧不紧，再决定动作轻重。`
        : '六亲定角色、六神定气氛，白话是：先认清谁在场、场上紧不紧，再决定动作轻重。',
    )
  }
  if (source.changedRelations?.[0]) {
    parts.push(plainFromChangedRelation(source.changedRelations[0].relation))
  } else if (source.movingRelations?.[0]) {
    parts.push(plainFromMovingRelation(source.movingRelations[0].relation))
  }
  if (source.yingQi) {
    parts.push(`时间上优先按${source.yingQi.primaryWindow}窗口观察现实反馈。`)
  }
  const worldResponseRelation = findLiuyaoWorldResponseRelation({
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
  })
  if (worldResponseRelation) {
    parts.push(
      worldResponseRelation.kind === '六冲'
        ? `世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}六冲，白话是：互动易顶牛，先降压对齐再试探。`
        : worldResponseRelation.kind === '六害'
          ? `世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}六害，白话是：互动易暗耗牵制，先降压对齐再试探。`
          : worldResponseRelation.kind === '相刑'
            ? `世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相刑，白话是：互动易别扭耗力，先降压对齐再试探。`
            : `世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}六合，白话是：互动易同频，先小范围确认再加码。`,
    )
  }
  const kongWang = findLiuyaoKongWang({
    dayGanZhi: source.dayGanZhi,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (kongWang) {
    parts.push(
      `${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}落${kongWang.xunShou}旬空，白话是：试探力偏虚，先验证再加压。`,
    )
  }
  const monthPo = findLiuyaoMonthPo({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (monthPo) {
    parts.push(
      `${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月建${monthPo.monthBranch}冲，白话是：关键爻易受月令冲击，先稳住再加压。`,
    )
  }
  const dayPo = findLiuyaoDayPo({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (dayPo) {
    parts.push(
      `${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日辰${dayPo.dayBranch}冲，白话是：关键爻当日易受冲击，先稳住再加压。`,
    )
  }
  const huaJinTui = findLiuyaoHuaJinTui({
    movingLines: source.movingLines,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    changedRelations: source.changedRelations,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (huaJinTui) {
    parts.push(
      huaJinTui.kind === '化进'
        ? `${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}化${huaJinTui.changedBranch}，白话是：趋势偏增强，可小步加压验证。`
        : `${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}化${huaJinTui.changedBranch}，白话是：趋势偏减弱，先稳住再加压。`,
    )
  }
  const dayHai = findLiuyaoDayHai({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (dayHai) {
    parts.push(
      `${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日辰${dayHai.dayBranch}六害，白话是：互动易暗耗牵制，先降压对齐再试探。`,
    )
  }
  const monthHai = findLiuyaoMonthHai({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (monthHai) {
    parts.push(
      `${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月建${monthHai.monthBranch}六害，白话是：互动易暗耗牵制，先降压对齐再试探。`,
    )
  }
  const dayXing = findLiuyaoDayXing({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (dayXing) {
    parts.push(
      `${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日辰${dayXing.dayBranch}相刑，白话是：互动易别扭耗力，先降压对齐再试探。`,
    )
  }
  const monthXing = findLiuyaoMonthXing({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (monthXing) {
    parts.push(
      `${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月建${monthXing.monthBranch}相刑，白话是：互动易别扭耗力，先降压对齐再试探。`,
    )
  }
  const sanHe = findLiuyaoSanHe({
    dayBranch: source.dayBranch,
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (sanHe) {
    parts.push(
      `${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}与日辰${sanHe.dayBranch}、月建${sanHe.monthBranch}成${sanHe.label}，白话是：力量易成局呼应，先小范围确认再加码。`,
    )
  }
  const dayBanHe = findLiuyaoDayBanHe({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (dayBanHe) {
    parts.push(
      `${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日辰${dayBanHe.dayBranch}半合，白话是：互动易半合呼应，先小范围确认再加码。`,
    )
  }
  const monthBanHe = findLiuyaoMonthBanHe({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  if (monthBanHe) {
    parts.push(
      `${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月建${monthBanHe.monthBranch}半合，白话是：互动易半合呼应，先小范围确认再加码。`,
    )
  }
  if (parts.length === 0) {
    return report.situation.opportunity || report.summary.conclusion
  }
  return parts.join('')
}

export const buildLiuyaoSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake'>>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('liuyao', report)
  const source = getLiuyaoSource(thread.divinationData)

  if (!source) return base

  const category = thread.intake?.category
  const worldResponseRelation = findLiuyaoWorldResponseRelation({
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
  })
  const kongWang = findLiuyaoKongWang({
    dayGanZhi: source.dayGanZhi,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const monthPo = findLiuyaoMonthPo({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const dayPo = findLiuyaoDayPo({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const huaJinTui = findLiuyaoHuaJinTui({
    movingLines: source.movingLines,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    changedRelations: source.changedRelations,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const dayHai = findLiuyaoDayHai({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const monthHai = findLiuyaoMonthHai({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const dayXing = findLiuyaoDayXing({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const monthXing = findLiuyaoMonthXing({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const sanHe = findLiuyaoSanHe({
    dayBranch: source.dayBranch,
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const dayBanHe = findLiuyaoDayBanHe({
    dayBranch: source.dayBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const monthBanHe = findLiuyaoMonthBanHe({
    monthBranch: source.monthBranch,
    worldYao: source.worldYao,
    responseYao: source.responseYao,
    yaoBranches: source.yaoBranches,
    useGodYaoPositions: source.useGod?.yaoPositions,
  })
  const signals = [
    report.divinationBasis.coreSignals[0] ?? '卦象信号一',
    report.divinationBasis.coreSignals[1] ?? '卦象信号二',
    report.divinationBasis.coreSignals[2] ?? '卦象信号三',
  ]

  return {
    ...base,
    translation: {
      title: '白话解释',
      text: buildProgramTranslation(source, report, category),
    },
    resultCard: createResultCard('六爻卦象结果', [
      { label: '本卦', value: source.originalHexagram.name },
      { label: '变卦', value: source.changedHexagram?.name ?? '无变卦' },
      { label: '动爻', value: source.movingLines.map(formatLine).join('、') || '无动爻' },
      {
        label: '世爻',
        value: isNonEmptyString(source.sixRelations?.[source.worldYao - 1])
          ? `${formatLine(source.worldYao)}持世·${source.sixRelations![source.worldYao - 1]}`
          : `${formatLine(source.worldYao)}持世`,
      },
      {
        label: '应爻',
        value: isNonEmptyString(source.sixRelations?.[source.responseYao - 1])
          ? `${formatLine(source.responseYao)}为应·${source.sixRelations![source.responseYao - 1]}`
          : `${formatLine(source.responseYao)}为应`,
      },
      ...(source.dayBranch ? [{ label: '日辰', value: source.dayBranch }] : []),
      ...(source.monthBranch ? [{ label: '月建', value: source.monthBranch }] : []),
      ...(source.sixRelations
        ? (() => {
            const value = source.sixRelations
              .map((item, index) => (item ? `${formatLine(index + 1)}${item}` : null))
              .filter(Boolean)
              .join('、')
            return value ? [{ label: '六亲', value }] : []
          })()
        : []),
      ...(source.sixSpirits
        ? (() => {
            const value = source.sixSpirits
              .map((item, index) => (item ? `${formatLine(index + 1)}${item}` : null))
              .filter(Boolean)
              .join('、')
            return value ? [{ label: '六神', value }] : []
          })()
        : []),
      ...(source.useGod
        ? [
            {
              label: '用神',
              value: `${source.useGod.relation}（${source.useGod.yaoPositions.map(formatLine).join('、')}）`,
            },
          ]
        : []),
      ...(worldResponseRelation
        ? [
            {
              label: `世应${worldResponseRelation.kind}`,
              value: `世${worldResponseRelation.worldBranch}·应${worldResponseRelation.responseBranch}`,
            },
          ]
        : []),
      ...(kongWang
        ? [
            {
              label: '空亡提示',
              value: `${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}（${kongWang.xunShou}旬）`,
            },
          ]
        : []),
      ...(monthPo
        ? [
            {
              label: '月破提示',
              value: `${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月${monthPo.monthBranch}冲`,
            },
          ]
        : []),
      ...(dayPo
        ? [
            {
              label: '日破提示',
              value: `${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日${dayPo.dayBranch}冲`,
            },
          ]
        : []),
      ...(huaJinTui
        ? [
            {
              label: `${huaJinTui.kind}提示`,
              value: `${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}`,
            },
          ]
        : []),
      ...(dayHai
        ? [
            {
              label: '日害提示',
              value: `${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日${dayHai.dayBranch}害`,
            },
          ]
        : []),
      ...(monthHai
        ? [
            {
              label: '月害提示',
              value: `${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月${monthHai.monthBranch}害`,
            },
          ]
        : []),
      ...(dayXing
        ? [
            {
              label: '日刑提示',
              value: `${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日${dayXing.dayBranch}刑`,
            },
          ]
        : []),
      ...(monthXing
        ? [
            {
              label: '月刑提示',
              value: `${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月${monthXing.monthBranch}刑`,
            },
          ]
        : []),
      ...(sanHe
        ? [
            {
              label: '三合提示',
              value: `${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}·日${sanHe.dayBranch}·月${sanHe.monthBranch}成${sanHe.label}`,
            },
          ]
        : []),
      ...(dayBanHe
        ? [
            {
              label: '日半合提示',
              value: `${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日${dayBanHe.dayBranch}半合`,
            },
          ]
        : []),
      ...(monthBanHe
        ? [
            {
              label: '月半合提示',
              value: `${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月${monthBanHe.monthBranch}半合`,
            },
          ]
        : []),
      ...(source.movingRelations
        ? [
            {
              label: '动爻日辰',
              value: source.movingRelations
                .map((item) => `${formatLine(item.yaoPosition)}${item.yaoBranch}${item.relation}`)
                .join('、'),
            },
          ]
        : []),
      ...(source.changedRelations
        ? [
            {
              label: '变爻回头',
              value: source.changedRelations
                .map(
                  (item) =>
                    `${formatLine(item.yaoPosition)}${item.originalBranch}→${item.changedBranch}${item.relation}`,
                )
                .join('、'),
            },
          ]
        : []),
      ...(source.yingQi
        ? [{ label: '应期窗口', value: `${source.yingQi.primaryWindow}（${source.yingQi.method}）` }]
        : []),
    ]),
    whyThisMatters: createWhyThisMatters('为什么这样看', '本次重点先看世应位置、动爻变化与当前主导力量。', [
      source.sixRelations?.[source.worldYao - 1] &&
      isNonEmptyString(source.sixRelations[source.worldYao - 1])
        ? `世爻在${formatLine(source.worldYao)}（六亲${source.sixRelations[source.worldYao - 1]}），代表当前主动方或主观意志所在位置。`
        : `世爻在${formatLine(source.worldYao)}，代表当前主动方或主观意志所在位置。`,
      source.sixRelations?.[source.responseYao - 1] &&
      isNonEmptyString(source.sixRelations[source.responseYao - 1])
        ? `应爻在${formatLine(source.responseYao)}（六亲${source.sixRelations[source.responseYao - 1]}），代表外部回应或对位条件。`
        : `应爻在${formatLine(source.responseYao)}，代表外部回应或对位条件。`,
      source.movingLines.length > 0
        ? `本卦出现${source.movingLines.length}处动爻，说明局势仍在变化。`
        : '本卦没有动爻，说明当前趋势相对稳定。',
      ...(source.useGod
        ? [
            `用神取${source.useGod.relation}（${getUseGodRelationGloss(source.useGod.relation, category)}），落在${source.useGod.yaoPositions.map(formatLine).join('、')}。${source.useGod.note ?? ''}`.trim(),
          ]
        : []),
      ...(worldResponseRelation
        ? [
            worldResponseRelation.kind === '六冲'
              ? `程序世应六冲：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相冲，白话边界是先降压对齐再试探，不得写成必然对抗失败。`
              : worldResponseRelation.kind === '六害'
                ? `程序世应六害：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相害，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`
                : worldResponseRelation.kind === '相刑'
                  ? `程序世应相刑：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相刑，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`
                  : `程序世应六合：世${worldResponseRelation.worldBranch}与应${worldResponseRelation.responseBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`,
          ]
        : []),
      ...(kongWang
        ? [
            `程序空亡：${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}落${kongWang.xunShou}旬空，白话边界是先验证再加压，不得写成必然无效或必然失败。`,
          ]
        : []),
      ...(monthPo
        ? [
            `程序月破：${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月建${monthPo.monthBranch}冲，白话边界是先稳住再加压，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(dayPo
        ? [
            `程序日破：${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日辰${dayPo.dayBranch}冲，白话边界是先稳住再加压，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(huaJinTui
        ? [
            huaJinTui.kind === '化进'
              ? `程序化进：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}，白话边界是可小步加压验证，不得写成必然顺利或绝对吉。`
              : `程序化退：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}，白话边界是先稳住再加压，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(dayHai
        ? [
            `程序日害：${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日辰${dayHai.dayBranch}六害，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(monthHai
        ? [
            `程序月害：${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月建${monthHai.monthBranch}六害，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(dayXing
        ? [
            `程序日刑：${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日辰${dayXing.dayBranch}相刑，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(monthXing
        ? [
            `程序月刑：${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月建${monthXing.monthBranch}相刑，白话边界是先降压对齐再试探，不得写成必然失败或绝对凶。`,
          ]
        : []),
      ...(sanHe
        ? [
            `程序三合：${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}与日辰${sanHe.dayBranch}、月建${sanHe.monthBranch}成${sanHe.label}，白话边界是先小范围确认再加码，不得写成必然顺利或绝对吉。`,
          ]
        : []),
      ...(dayBanHe
        ? [
            `程序日半合：${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日辰${dayBanHe.dayBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利或绝对吉。`,
          ]
        : []),
      ...(monthBanHe
        ? [
            `程序月半合：${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月建${monthBanHe.monthBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利或绝对吉。`,
          ]
        : []),
      ...(source.yingQi ? source.yingQi.reasons : []),
    ]),
    actionLinks: signals.map((signal, index) =>
      createActionLink(
        signal,
        buildProgramPlainLanguage(source, signal, index, category),
        getPrimaryAction(report, index, category),
      ),
    ),
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      source.yingQi
        ? `程序应期线索优先看${source.yingQi.primaryWindow}：${source.yingQi.reasons[0] ?? '先观察再推进。'}`
        : source.movingLines.length > 0
          ? '先看 7 天与 30 天内的节奏变化，再决定是否继续推进。'
          : '先看 30 天内的稳定趋势，再决定是否调整长期期待。',
      source.yingQi?.reasons?.length
        ? source.yingQi.reasons
        : (getCategoryTimingReasons(category) ??
          (source.movingLines.length > 0
            ? [
                '短期先看 7 天，是为了观察第一轮变化是否出现。',
                '30 天用于观察外部回应、节奏和资源条件是否成形。',
                '90 天是中期复盘节点，用来判断是否值得继续投入。',
              ]
            : [
                '先看 30 天，是为了确认局势是否保持当前稳定状态。',
                '接着看 90 天，用来观察外部回应与节奏是否逐步成形。',
                '如果 90 天内仍无明显变化，就要重新评估投入价值。',
              ])),
      [
        { label: '7 天', text: report.timeline.sevenDays },
        { label: '30 天', text: report.timeline.thirtyDays },
        { label: '90 天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
