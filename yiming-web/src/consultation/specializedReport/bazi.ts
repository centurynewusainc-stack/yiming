import { hasBaziSkippedReason } from '../../games/bazi/chartAnchor'
import { tenGodRoleGloss } from '../categoryGloss'
import { findBaziDayHourRelation } from '../../games/bazi/engine/dayHourRelation'
import { findBaziDayMonthRelation } from '../../games/bazi/engine/dayMonthRelation'
import { findBaziDayYearRelation } from '../../games/bazi/engine/dayYearRelation'
import { findBaziMonthHourRelation } from '../../games/bazi/engine/monthHourRelation'
import { findBaziYearMonthRelation } from '../../games/bazi/engine/yearMonthRelation'
import { findBaziYearHourRelation } from '../../games/bazi/engine/yearHourRelation'
import { baziKongWangPillarLabel, findBaziKongWang } from '../../games/bazi/engine/kongWang'
import {
  hasValidDayMasterStrengthSignal,
  readDayMasterStrengthEvidence,
  readDayMasterStrengthLabel,
} from '../../games/bazi/engine/dayMasterStrength'
import { readDayMasterStem } from '../../games/bazi/engine/dayMasterStem'
import { hasValidDayMasterRootsSignal } from '../../games/bazi/engine/dayMasterRoots'
import { hasValidHiddenStemsSignal } from '../../games/bazi/engine/hiddenStems'
import { hasValidNaYinSignal, readDayNaYin } from '../../games/bazi/engine/naYin'
import { readMonthTenGod } from '../../games/bazi/engine/tenGods'
import { readMonthTwelveStage } from '../../games/bazi/engine/twelveStages'
import type { ConsultationMethod, ConsultationReport, ConsultationThread } from '../types'
import {
  createActionLink,
  createResultCard,
  createTimingSection,
  createWhyThisMatters,
  getCategoryTimingReasons,
  getPrimaryAction,
  isNonEmptyString,
  isRecord,
} from './helpers'
import type { BaziSource, SpecializedReportModel } from './types'

const getBaziSource = (value: unknown): BaziSource | null => {
  if (!isRecord(value)) return null
  // 跳过盘即使有残留四柱也不进专项富化，避免假日主/十神/冲合信号
  if (hasBaziSkippedReason(value)) return null

  const { gender, zodiacAnimal, constellation, fourPillars, wuxingAnalysis, keyPoints, dayMaster, tenGods, dayMasterStrength, hiddenStems, dayMasterRoots, twelveStages, naYin } = value

  const hasPillar = (pillar: unknown): pillar is { stem: string; branch: string } =>
    isRecord(pillar) && isNonEmptyString(pillar.stem) && isNonEmptyString(pillar.branch)

  if ((gender !== '男' && gender !== '女') || !isNonEmptyString(zodiacAnimal)) {
    return null
  }

  if (
    !isRecord(fourPillars) ||
    !hasPillar(fourPillars.year) ||
    !hasPillar(fourPillars.month) ||
    !hasPillar(fourPillars.day) ||
    !hasPillar(fourPillars.hour)
  ) {
    return null
  }

  if (!isRecord(wuxingAnalysis) || !Object.values(wuxingAnalysis).every((item) => typeof item === 'number')) {
    return null
  }

  if (!Array.isArray(keyPoints) || keyPoints.length === 0 || !keyPoints.every(isNonEmptyString)) {
    return null
  }

  const parsedTenGods = (() => {
    if (
      !isRecord(tenGods) ||
      !isRecord(tenGods.byPillar) ||
      typeof tenGods.byPillar.year !== 'string' ||
      typeof tenGods.byPillar.month !== 'string' ||
      typeof tenGods.byPillar.day !== 'string' ||
      typeof tenGods.byPillar.hour !== 'string' ||
      !Array.isArray(tenGods.summary) ||
      !tenGods.summary.every((item) => typeof item === 'string')
    ) {
      return undefined
    }

    const byPillar = {
      year: isNonEmptyString(tenGods.byPillar.year) ? tenGods.byPillar.year.trim() : '',
      month: isNonEmptyString(tenGods.byPillar.month) ? tenGods.byPillar.month.trim() : '',
      day: isNonEmptyString(tenGods.byPillar.day) ? tenGods.byPillar.day.trim() : '',
      hour: isNonEmptyString(tenGods.byPillar.hour) ? tenGods.byPillar.hour.trim() : '',
    }
    const summary = (tenGods.summary as string[])
      .map((item) => item.trim())
      .filter(isNonEmptyString)
    const hasSignal =
      Object.values(byPillar).some((item) => item.length > 0) || summary.length > 0

    return hasSignal ? { byPillar, summary } : undefined
  })()

  const parsedStrength = (() => {
    if (!hasValidDayMasterStrengthSignal(dayMasterStrength)) return undefined
    const label = readDayMasterStrengthLabel(dayMasterStrength)
    if (!label) return undefined
    return {
      label,
      evidence: readDayMasterStrengthEvidence(dayMasterStrength),
    }
  })()

  const isStemArray = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every((item) => typeof item === 'string')

  const parsedHiddenStems =
    hasValidHiddenStemsSignal(hiddenStems) &&
    isRecord(hiddenStems) &&
    isRecord(hiddenStems.byPillar) &&
    isStemArray(hiddenStems.byPillar.year) &&
    isStemArray(hiddenStems.byPillar.month) &&
    isStemArray(hiddenStems.byPillar.day) &&
    isStemArray(hiddenStems.byPillar.hour)
      ? {
          byPillar: {
            year: hiddenStems.byPillar.year.map((item) => item.trim()).filter(isNonEmptyString),
            month: hiddenStems.byPillar.month.map((item) => item.trim()).filter(isNonEmptyString),
            day: hiddenStems.byPillar.day.map((item) => item.trim()).filter(isNonEmptyString),
            hour: hiddenStems.byPillar.hour.map((item) => item.trim()).filter(isNonEmptyString),
          },
        }
      : undefined

  const parsedRoots = (() => {
    if (!hasValidDayMasterRootsSignal(dayMasterRoots) || !isRecord(dayMasterRoots)) return undefined
    return {
      dayMaster: dayMasterRoots.dayMaster as string,
      rootedPillars: dayMasterRoots.rootedPillars as Array<'year' | 'month' | 'day' | 'hour'>,
      hasRoot: dayMasterRoots.hasRoot as boolean,
    }
  })()

  const parsedTwelveStages = (() => {
    if (
      !isRecord(twelveStages) ||
      !isNonEmptyString(twelveStages.dayMaster) ||
      !isRecord(twelveStages.byPillar) ||
      typeof twelveStages.byPillar.year !== 'string' ||
      typeof twelveStages.byPillar.month !== 'string' ||
      typeof twelveStages.byPillar.day !== 'string' ||
      typeof twelveStages.byPillar.hour !== 'string'
    ) {
      return undefined
    }

    const byPillar = {
      year: isNonEmptyString(twelveStages.byPillar.year) ? twelveStages.byPillar.year.trim() : '',
      month: isNonEmptyString(twelveStages.byPillar.month) ? twelveStages.byPillar.month.trim() : '',
      day: isNonEmptyString(twelveStages.byPillar.day) ? twelveStages.byPillar.day.trim() : '',
      hour: isNonEmptyString(twelveStages.byPillar.hour) ? twelveStages.byPillar.hour.trim() : '',
    }
    const hasSignal = Object.values(byPillar).some((item) => item.length > 0)

    return hasSignal
      ? {
          dayMaster: twelveStages.dayMaster.trim(),
          byPillar,
        }
      : undefined
  })()

  const parsedNaYin = (() => {
    if (
      !hasValidNaYinSignal(naYin) ||
      !isRecord(naYin) ||
      !isRecord(naYin.byPillar) ||
      typeof naYin.byPillar.year !== 'string' ||
      typeof naYin.byPillar.month !== 'string' ||
      typeof naYin.byPillar.day !== 'string' ||
      typeof naYin.byPillar.hour !== 'string'
    ) {
      return undefined
    }

    const byPillar = {
      year: isNonEmptyString(naYin.byPillar.year) ? naYin.byPillar.year.trim() : '',
      month: isNonEmptyString(naYin.byPillar.month) ? naYin.byPillar.month.trim() : '',
      day: isNonEmptyString(naYin.byPillar.day) ? naYin.byPillar.day.trim() : '',
      hour: isNonEmptyString(naYin.byPillar.hour) ? naYin.byPillar.hour.trim() : '',
    }
    const hasSignal = Object.values(byPillar).some((item) => item.length > 0)

    return hasSignal ? { byPillar } : undefined
  })()

  return {
    gender,
    zodiacAnimal: zodiacAnimal.trim(),
    ...(isNonEmptyString(constellation) ? { constellation: constellation.trim() } : {}),
    fourPillars: {
      year: {
        stem: fourPillars.year.stem.trim(),
        branch: fourPillars.year.branch.trim(),
      },
      month: {
        stem: fourPillars.month.stem.trim(),
        branch: fourPillars.month.branch.trim(),
      },
      day: {
        stem: fourPillars.day.stem.trim(),
        branch: fourPillars.day.branch.trim(),
      },
      hour: {
        stem: fourPillars.hour.stem.trim(),
        branch: fourPillars.hour.branch.trim(),
      },
    },
    wuxingAnalysis: wuxingAnalysis as Record<string, number>,
    keyPoints: keyPoints.map((item) => item.trim()),
    dayMaster: readDayMasterStem(dayMaster) ?? undefined,
    tenGods: parsedTenGods,
    dayMasterStrength: parsedStrength,
    hiddenStems: parsedHiddenStems,
    dayMasterRoots: parsedRoots,
    twelveStages: parsedTwelveStages,
    naYin: parsedNaYin,
  }
}

const getDominantWuxing = (wuxingAnalysis: Record<string, number>): string => {
  return Object.entries(wuxingAnalysis).sort((left, right) => right[1] - left[1])[0]?.[0] ?? '平衡'
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

export const buildBaziSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake'>>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('bazi', report)
  const source = getBaziSource(thread.divinationData)

  if (!source) return base
  const category = thread.intake?.category

  const dominantWuxing = getDominantWuxing(source.wuxingAnalysis)
  const stageFocus = report.divinationBasis.coreSignals[2] ?? report.situation.currentState
  const dayMasterLabel = source.dayMaster
    ? `${source.dayMaster}（${source.fourPillars.day.stem}${source.fourPillars.day.branch}）`
    : `${source.fourPillars.day.stem}${source.fourPillars.day.branch}`
  const dayMasterCardValue = source.dayMasterStrength
    ? `${dayMasterLabel}·${source.dayMasterStrength.label}`
    : dayMasterLabel
  const monthTenGod = readMonthTenGod(source.tenGods)
  const tenGodsLabel = (() => {
    if (!source.tenGods) return null
    const parts = [
      source.tenGods.byPillar.year ? `年${source.tenGods.byPillar.year}` : null,
      source.tenGods.byPillar.month ? `月${source.tenGods.byPillar.month}` : null,
      source.tenGods.byPillar.hour ? `时${source.tenGods.byPillar.hour}` : null,
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(' / ') : null
  })()

  const rootLabel = source.dayMasterRoots
    ? source.dayMasterRoots.hasRoot
      ? `通根于${source.dayMasterRoots.rootedPillars
          .map((pillar) => ({ year: '年', month: '月', day: '日', hour: '时' })[pillar])
          .join('、')}`
      : '日主未见通根'
    : null
  const dayHiddenRaw = source.hiddenStems?.byPillar.day?.filter(Boolean).join('') ?? ''
  const dayHidden = dayHiddenRaw || null
  const monthStage = readMonthTwelveStage(source.twelveStages)
  const dayNaYin = readDayNaYin(source.naYin)
  const dayMonthRelation = findBaziDayMonthRelation({
    dayBranch: source.fourPillars.day.branch,
    monthBranch: source.fourPillars.month.branch,
  })
  const dayHourRelation = findBaziDayHourRelation({
    dayBranch: source.fourPillars.day.branch,
    hourBranch: source.fourPillars.hour.branch,
  })
  const dayYearRelation = findBaziDayYearRelation({
    dayBranch: source.fourPillars.day.branch,
    yearBranch: source.fourPillars.year.branch,
  })
  const monthHourRelation = findBaziMonthHourRelation({
    monthBranch: source.fourPillars.month.branch,
    hourBranch: source.fourPillars.hour.branch,
  })
  const yearMonthRelation = findBaziYearMonthRelation({
    yearBranch: source.fourPillars.year.branch,
    monthBranch: source.fourPillars.month.branch,
  })
  const yearHourRelation = findBaziYearHourRelation({
    yearBranch: source.fourPillars.year.branch,
    hourBranch: source.fourPillars.hour.branch,
  })
  const kongWang = findBaziKongWang({
    dayGanZhi: `${source.fourPillars.day.stem}${source.fourPillars.day.branch}`,
    yearBranch: source.fourPillars.year.branch,
    monthBranch: source.fourPillars.month.branch,
    hourBranch: source.fourPillars.hour.branch,
  })

  return {
    ...base,
    translation: {
      title: '白话解释',
      text: [
        source.dayMasterStrength
          ? `日主${dayMasterLabel}程序判为${source.dayMasterStrength.label}，白话是：先按承接力安排节奏，${source.dayMasterStrength.evidence[0] ?? '再谈扩张'}（启发式，不是每日运势）。`
          : `日主${dayMasterLabel}，当前更看${dominantWuxing}气是否走顺，先稳住阶段节奏再加码。`,
        rootLabel
          ? source.dayMasterRoots?.hasRoot
            ? `通根证据：${rootLabel}，白话是：日主在地支有根，判断强弱时要把根气算进去。`
            : '通根证据：日主未见通根，白话是：力量偏虚浮，不宜把目标拉得太猛。'
          : '',
        monthTenGod
          ? `月柱十神为${monthTenGod}（${tenGodRoleGloss(monthTenGod, category)}），白话是：先看它怎么帮你或耗你，再谈加减码。`
          : '',
        monthStage
          ? `月令十二长生为${monthStage}，白话是：当前阶段气机偏这个状态，节奏安排要跟着阶段走，不要硬逆。`
          : '',
        dayNaYin ? `日柱纳音${dayNaYin}，白话是：气质底色参考，不单独当吉凶结论。` : '',
        dayMonthRelation
          ? dayMonthRelation.kind === '六冲'
            ? `日月六冲：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相冲，白话是：阶段内外易顶牛，先降压对齐再小步调整。`
            : dayMonthRelation.kind === '六害'
              ? `日月六害：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相害，白话是：阶段内外易暗耗牵制，先降压对齐再小步调整。`
              : dayMonthRelation.kind === '相刑'
                ? `日月相刑：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相刑，白话是：阶段内外易别扭耗力，先降压对齐再小步调整。`
                : dayMonthRelation.kind === '半合'
                  ? `日月半合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}半合，白话是：阶段内外易半合呼应，先小范围确认再加码。`
                  : `日月六合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相合，白话是：阶段内外易同频，先小范围确认再加码。`
          : '',
        dayHourRelation
          ? dayHourRelation.kind === '六冲'
            ? `日时六冲：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相冲，白话是：当日内外节奏易顶牛，先降压对齐再小步调整。`
            : dayHourRelation.kind === '六害'
              ? `日时六害：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相害，白话是：当日内外节奏易暗耗牵制，先降压对齐再小步调整。`
              : dayHourRelation.kind === '相刑'
                ? `日时相刑：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相刑，白话是：当日内外节奏易别扭耗力，先降压对齐再小步调整。`
                : dayHourRelation.kind === '半合'
                  ? `日时半合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}半合，白话是：当日内外节奏易半合呼应，先小范围确认再加码。`
                  : `日时六合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相合，白话是：当日内外节奏易同频，先小范围确认再加码。`
          : '',
        dayYearRelation
          ? dayYearRelation.kind === '六冲'
            ? `年日六冲：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相冲，白话是：长线内外易顶牛，先降压对齐再小步调整。`
            : dayYearRelation.kind === '六害'
              ? `年日六害：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相害，白话是：长线内外易暗耗牵制，先降压对齐再小步调整。`
              : dayYearRelation.kind === '相刑'
                ? `年日相刑：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相刑，白话是：长线内外易别扭耗力，先降压对齐再小步调整。`
                : dayYearRelation.kind === '半合'
                  ? `年日半合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}半合，白话是：长线内外易半合呼应，先小范围确认再加码。`
                  : `年日六合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相合，白话是：长线内外易同频，先小范围确认再加码。`
          : '',
        monthHourRelation
          ? monthHourRelation.kind === '六冲'
            ? `月时六冲：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相冲，白话是：落地节奏易顶牛，先降压对齐再小步调整。`
            : monthHourRelation.kind === '六害'
              ? `月时六害：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相害，白话是：落地节奏易暗耗牵制，先降压对齐再小步调整。`
              : monthHourRelation.kind === '相刑'
                ? `月时相刑：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相刑，白话是：落地节奏易别扭耗力，先降压对齐再小步调整。`
                : monthHourRelation.kind === '半合'
                  ? `月时半合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}半合，白话是：落地节奏易半合呼应，先小范围确认再加码。`
                  : `月时六合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相合，白话是：落地节奏易同频，先小范围确认再加码。`
          : '',
        yearMonthRelation
          ? yearMonthRelation.kind === '六冲'
            ? `年月六冲：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相冲，白话是：背景与阶段易顶牛，先降压对齐再小步调整。`
            : yearMonthRelation.kind === '六害'
              ? `年月六害：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相害，白话是：背景与阶段易暗耗牵制，先降压对齐再小步调整。`
              : yearMonthRelation.kind === '相刑'
                ? `年月相刑：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相刑，白话是：背景与阶段易别扭耗力，先降压对齐再小步调整。`
                : yearMonthRelation.kind === '半合'
                  ? `年月半合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}半合，白话是：背景与阶段易半合呼应，先小范围确认再加码。`
                  : `年月六合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相合，白话是：背景与阶段易同频，先小范围确认再加码。`
          : '',
        yearHourRelation
          ? yearHourRelation.kind === '六冲'
            ? `年时六冲：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相冲，白话是：背景与落地易顶牛，先降压对齐再小步调整。`
            : yearHourRelation.kind === '六害'
              ? `年时六害：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相害，白话是：背景与落地易暗耗牵制，先降压对齐再小步调整。`
              : yearHourRelation.kind === '相刑'
                ? `年时相刑：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相刑，白话是：背景与落地易别扭耗力，先降压对齐再小步调整。`
                : yearHourRelation.kind === '半合'
                  ? `年时半合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}半合，白话是：背景与落地易半合呼应，先小范围确认再加码。`
                  : `年时六合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相合，白话是：背景与落地易同频，先小范围确认再加码。`
          : '',
        kongWang
          ? `${baziKongWangPillarLabel(kongWang.pillar)}支${kongWang.branch}落${kongWang.xunShou}旬空，白话是：试探力偏虚，先验证再加压。`
          : '',
      ]
        .filter(Boolean)
        .join(''),
    },
    resultCard: createResultCard('八字命理重点', [
      { label: '日主', value: dayMasterCardValue },
      ...(source.dayMasterStrength
        ? [{ label: '强弱依据', value: `${source.dayMasterStrength.label}（启发式）` }]
        : []),
      ...(monthTenGod ? [{ label: '月柱十神', value: monthTenGod }] : []),
      ...(rootLabel ? [{ label: '通根', value: rootLabel }] : []),
      ...(monthStage ? [{ label: '月令长生', value: monthStage }] : []),
      ...(dayNaYin ? [{ label: '日柱纳音', value: dayNaYin }] : []),
      ...(dayMonthRelation
        ? [
            {
              label: `日月${dayMonthRelation.kind}`,
              value: `日${dayMonthRelation.dayBranch}·月${dayMonthRelation.monthBranch}`,
            },
          ]
        : []),
      ...(dayHourRelation
        ? [
            {
              label: `日时${dayHourRelation.kind}`,
              value: `日${dayHourRelation.dayBranch}·时${dayHourRelation.hourBranch}`,
            },
          ]
        : []),
      ...(dayYearRelation
        ? [
            {
              label: `年日${dayYearRelation.kind}`,
              value: `日${dayYearRelation.dayBranch}·年${dayYearRelation.yearBranch}`,
            },
          ]
        : []),
      ...(monthHourRelation
        ? [
            {
              label: `月时${monthHourRelation.kind}`,
              value: `月${monthHourRelation.monthBranch}·时${monthHourRelation.hourBranch}`,
            },
          ]
        : []),
      ...(yearMonthRelation
        ? [
            {
              label: `年月${yearMonthRelation.kind}`,
              value: `年${yearMonthRelation.yearBranch}·月${yearMonthRelation.monthBranch}`,
            },
          ]
        : []),
      ...(yearHourRelation
        ? [
            {
              label: `年时${yearHourRelation.kind}`,
              value: `年${yearHourRelation.yearBranch}·时${yearHourRelation.hourBranch}`,
            },
          ]
        : []),
      ...(kongWang
        ? [
            {
              label: '空亡提示',
              value: `${baziKongWangPillarLabel(kongWang.pillar)}支${kongWang.branch}（${kongWang.xunShou}旬）`,
            },
          ]
        : []),
      ...(dayHidden ? [{ label: '日支藏干', value: dayHidden }] : []),
      ...(tenGodsLabel ? [{ label: '十神概览', value: tenGodsLabel }] : []),
      { label: '五行重心', value: dominantWuxing },
      { label: '命理重心', value: report.divinationBasis.coreSignals[0] ?? '当前命理重心待观察' },
      { label: '当前阶段重点', value: stageFocus },
      { label: '用神方向提示', value: source.keyPoints[0] ?? '先稳住重心，再谈扩张' },
    ]),
    whyThisMatters: createWhyThisMatters(
      '为什么这样看',
      '八字更强调底层状态、阶段重心和长期节奏，而不是单一短期波动。',
      [
        source.dayMasterStrength
          ? `日主为${source.fourPillars.day.stem}${source.fourPillars.day.branch}（${source.dayMasterStrength.label}），决定了当前主导力量和承压方式。`
          : `日主为${source.fourPillars.day.stem}${source.fourPillars.day.branch}，决定了当前主导力量和承压方式。`,
        monthTenGod
          ? `程序月柱十神为${monthTenGod}，解释时以程序派生为准，不另行改算。`
          : tenGodsLabel
            ? `可见十神为${tenGodsLabel}，解释时以程序派生结果为准，不另行改算。`
            : `${dominantWuxing}气更强，说明当前判断重点要放在资源如何流通与平衡。`,
        source.dayMasterStrength
          ? `程序启发式强弱证据：${source.dayMasterStrength.evidence[0] ?? '见排盘证据'}。`
          : '',
        rootLabel
          ? `程序通根：${rootLabel}${dayHidden ? `；日支藏干${dayHidden}` : ''}。`
          : '当前阶段更看重节奏是否稳固，因此要先判断能否承接后续变化，而不是立刻求快。',
        monthStage ? `程序月令十二长生：${monthStage}（阶段气机，不是每日运势）。` : '',
        dayMonthRelation
          ? dayMonthRelation.kind === '六冲'
            ? `程序日月六冲：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : dayMonthRelation.kind === '六害'
              ? `程序日月六害：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : dayMonthRelation.kind === '相刑'
                ? `程序日月相刑：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : dayMonthRelation.kind === '半合'
                  ? `程序日月半合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序日月六合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        dayHourRelation
          ? dayHourRelation.kind === '六冲'
            ? `程序日时六冲：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : dayHourRelation.kind === '六害'
              ? `程序日时六害：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : dayHourRelation.kind === '相刑'
                ? `程序日时相刑：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : dayHourRelation.kind === '半合'
                  ? `程序日时半合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序日时六合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        dayYearRelation
          ? dayYearRelation.kind === '六冲'
            ? `程序年日六冲：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : dayYearRelation.kind === '六害'
              ? `程序年日六害：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : dayYearRelation.kind === '相刑'
                ? `程序年日相刑：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : dayYearRelation.kind === '半合'
                  ? `程序年日半合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序年日六合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        monthHourRelation
          ? monthHourRelation.kind === '六冲'
            ? `程序月时六冲：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : monthHourRelation.kind === '六害'
              ? `程序月时六害：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : monthHourRelation.kind === '相刑'
                ? `程序月时相刑：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : monthHourRelation.kind === '半合'
                  ? `程序月时半合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序月时六合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        yearMonthRelation
          ? yearMonthRelation.kind === '六冲'
            ? `程序年月六冲：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : yearMonthRelation.kind === '六害'
              ? `程序年月六害：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : yearMonthRelation.kind === '相刑'
                ? `程序年月相刑：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : yearMonthRelation.kind === '半合'
                  ? `程序年月半合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序年月六合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        yearHourRelation
          ? yearHourRelation.kind === '六冲'
            ? `程序年时六冲：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相冲，白话边界是先降压对齐再小步调整，不得写成必然对抗失败。`
            : yearHourRelation.kind === '六害'
              ? `程序年时六害：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相害，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
              : yearHourRelation.kind === '相刑'
                ? `程序年时相刑：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相刑，白话边界是先降压对齐再小步调整，不得写成必然失败或绝对凶。`
                : yearHourRelation.kind === '半合'
                  ? `程序年时半合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}半合，白话边界是先小范围确认再加码，不得写成必然顺利。`
                  : `程序年时六合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相合，白话边界是先小范围确认再加码，不得写成必然顺利。`
          : '',
        kongWang
          ? `程序空亡：${baziKongWangPillarLabel(kongWang.pillar)}支${kongWang.branch}落${kongWang.xunShou}旬空，白话边界是先验证再加压，不得写成必然无效或每日运势。`
          : '',
      ].filter(Boolean),
    ),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ??
          (source.dayMasterStrength
            ? `日主：${source.dayMaster ?? dayMasterLabel}（${source.dayMasterStrength.label}）`
            : '命理信号一'),
        source.dayMasterStrength
          ? `程序强弱判为${source.dayMasterStrength.label}，白话是：先确认承接力是否够稳，避免在节奏还没站稳时把目标拉得太快。`
          : '先确认当前阶段的承接力是否够稳，避免在节奏还没站稳时把目标拉得太快。',
        getPrimaryAction(report, 0, category),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ??
          (monthTenGod
            ? `十神：月${monthTenGod}`
            : rootLabel
              ? `通根：${rootLabel}`
              : source.dayMaster
                ? `日主：${source.dayMaster}`
                : '命理信号二'),
        monthTenGod
          ? `程序月柱十神${monthTenGod}（${tenGodRoleGloss(monthTenGod, category)}），白话是：先看这个功能角色怎么帮你或耗你，再决定加减码。`
          : rootLabel
            ? source.dayMasterRoots?.hasRoot
              ? `程序通根${rootLabel}，白话是：日主有根可借力，但仍要先调顺${dominantWuxing}节奏再加码。`
              : `程序未见通根，白话是：先把根基补稳，再谈扩张；当前更要调顺${dominantWuxing}资源。`
            : `${dominantWuxing}的倾向更明显，说明这阶段要先调顺资源和节奏，再考虑继续加码。`,
        getPrimaryAction(report, 1, category),
      ),
      createActionLink(
        stageFocus,
        report.situation.obstacle
          ? `当前阶段重点是先稳住节奏，尤其要避免${report.situation.obstacle}带来的额外消耗。`
          : '当前阶段重点是先把节奏走稳，再决定下一轮是否扩大投入。',
        getPrimaryAction(report, 2, category),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '八字偏长期节奏，所以 7 / 30 / 90 天更像阶段观察点，而不是精准应期。',
      getCategoryTimingReasons(category) ?? [
        '7 天用于观察当前状态是否正在偏离既有节奏。',
        '30 天适合复盘阶段反馈，判断方向是否稳定。',
        '90 天代表一个更完整的阶段节点，适合重新评估是否继续投入。',
      ],
      [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
