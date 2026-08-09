import { generateBaZiChart } from '../games/bazi/logic'
import { generateHexagram } from '../games/liuyao/logic'
import { selectUseGod, hasValidUseGodSignal } from '../games/liuyao/useGod'
import { suggestYingQiHints } from '../games/liuyao/yingQi'
import { generateQiMenChart } from '../games/qimen/logic'
import { findBaziDayHourRelation } from '../games/bazi/engine/dayHourRelation'
import { findBaziDayMonthRelation } from '../games/bazi/engine/dayMonthRelation'
import { findBaziDayYearRelation } from '../games/bazi/engine/dayYearRelation'
import { findBaziMonthHourRelation } from '../games/bazi/engine/monthHourRelation'
import { findBaziYearMonthRelation } from '../games/bazi/engine/yearMonthRelation'
import { findBaziYearHourRelation } from '../games/bazi/engine/yearHourRelation'
import { baziKongWangPillarLabel, findBaziKongWang } from '../games/bazi/engine/kongWang'
import { readMonthTenGod } from '../games/bazi/engine/tenGods'
import { readDayMasterStrengthLabel } from '../games/bazi/engine/dayMasterStrength'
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
import { hasSubstantialChartText, readSubstantialChartString, readYaoBranches, readNamedPillarBranch, readNamedDayGanZhi } from '../games/shared/chartString'
import { hasBaziSkippedReason, readBaziSkippedReason } from '../games/bazi/chartAnchor'
import { findLiuyaoWorldResponseRelation } from '../games/liuyao/worldResponseRelation'
import { findQimenDoorPressure, findQimenFanYinPalace, findQimenFuYinPalace, findQimenHourKongWang, findQimenJiXing, findQimenRuMu, findQimenStarPressure, formatQimenFanYinLabel, formatQimenPalaceLabel, toQimenPalaceLites } from '../games/qimen/yinYangPattern'
import { analyzeDream } from '../games/zhougong/logic'
import { readDreamKeywords, readFirstDreamCategoryName } from '../games/zhougong/dreamAnchor'
import { readPalmistryLineText } from '../games/palmistry/mainLineAnchor'
import { getAnonymousBirthProfile } from '../core/anonymousProfile'
import { appendMemoryEvent, listMemoryEvents, mergeMemoryEvents } from '../core/memoryTimeline'
import { isMemoryContextEnabled, selectAuthorizedMemories } from '../core/memoryConsent'
import { fetchCloudLifeObjects, fetchCloudMemoryEvents, isCloudProfileAvailable } from '../core/trustedDataApi'
import { lifeObjectKindLabel, listLifeObjects, mergeLifeObjects, selectLifeContextObjects } from '../memory/lifeModel'
import { getTextAnalysis } from '../masters/service'
import { buildConsultationReportPrompt } from './prompt'
import { hasValidConsultationChartSignal, shouldUseFallbackReportOnly } from './chartSignalGate'
import { shouldSyncConsultationThread } from './recordSync'
import { syncCreatedConsultationRecord, syncUnlockedConsultationRecord } from './reportSyncHelpers'
import { shouldRecomputeRecordSummarySignals, sanitizeConsultationSummary } from './recordSummary'
import { buildFallbackReport, dreamFortuneToneLabel, methodLabel } from './reportTemplate'
import {
  dreamCategoryGloss,
  palmistryCategoryGloss,
  tenGodRoleGloss,
  getUseGodRelationGloss,
  usefulDoorGloss,
} from './categoryGloss'
import { categoryAvoid, categoryImmediate } from './categoryActionPlan'
import {
  filterChartProgramSignals,
  filterProgramSignals,
  isBlankProgramSignalShell,
  isKnowledgeBasisSignal,
  isKnowledgeFrameworkSignal,
  keepsProgramExplanation,
  displayChartSignals,
  resolveMemoryProgramHint,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
} from './programSignals'
import { preferredStylePromptHint } from './preferredStyle'
import { readingBoundaryPromptHint } from './methodReadingBoundaryCopy'
import { getConsultationThread, saveConsultationThread } from './storage'
import type {
  ConsultationBirthInfo,
  ConsultationCategory,
  ConsultationIntake,
  ConsultationMethod,
  ConsultationReport,
  ConsultationThread,
} from './types'
import { mapGenderForBaZi, parseBirthDateTime, canChartBaZiBirthInfo } from './baziChartInputs'
import { recommendMethod } from './methodRecommendation'
import { buildFollowUpKnowledgeHint } from './followUpKnowledge'
import { getConsultationPreferences, saveConsultationPreferences } from '../core/consultationPreferences'
import { recordMethodQualityOutcome } from '../quality/qualityMetrics'
import { retrieveKnowledgeCandidates, type KnowledgeRetrievalTrace } from '../knowledge/retrieval/client'
import { isConsultationOrchestratorCandidateEnabled, runConsultationOrchestrator } from '../advisor/orchestratorClient'
import type { ConsultationOrchestratorResult } from '../advisor/orchestratorTypes'

const createId = (prefix: string): string => `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

export const mergeProgramBasis = (
  fullReport: ConsultationReport,
  fallbackReport: ConsultationReport,
): ConsultationReport => {
  const knowledgeReferences = Array.from(
    new Map(
      [...(fallbackReport.knowledgeReferences ?? []), ...(fullReport.knowledgeReferences ?? [])]
        .map((reference) => [`${reference.topicId}@${reference.version}`, reference]),
    ).values(),
  )
  const fallbackChart = filterChartProgramSignals(fallbackReport.divinationBasis.coreSignals)
  const fallbackKnowledge = filterProgramSignals(fallbackReport.divinationBasis.coreSignals).find(
    isKnowledgeBasisSignal,
  )
  if (fallbackChart.length === 0 && !fallbackKnowledge) {
    const sanitized = sanitizeBasisSignals(fullReport.divinationBasis.coreSignals, 5)
    return {
      ...fullReport,
      ...(knowledgeReferences.length > 0 ? { knowledgeReferences } : {}),
      divinationBasis: {
        ...fullReport.divinationBasis,
        coreSignals:
          sanitized.length > 0
            ? sanitized
            : [fullReport.divinationBasis.methodLabel].filter(Boolean),
      },
    }
  }

  const chartSignals = Array.from(
    new Set([
      ...fallbackChart,
      ...filterChartProgramSignals(fullReport.divinationBasis.coreSignals),
    ]),
  )
  const restSignals = Array.from(
    new Set([
      ...fallbackReport.divinationBasis.coreSignals,
      ...fullReport.divinationBasis.coreSignals,
    ]),
  ).filter(
    (signal) =>
      !isKnowledgeBasisSignal(signal) &&
      !isKnowledgeFrameworkSignal(signal) &&
      !isBlankProgramSignalShell(signal) &&
      !chartSignals.includes(signal),
  )
  const knowledgeSignal = [
    ...filterProgramSignals(fallbackReport.divinationBasis.coreSignals),
    ...filterProgramSignals(fullReport.divinationBasis.coreSignals),
  ].find(isKnowledgeBasisSignal)

  const mergedSignals = [...chartSignals, ...restSignals]
  if (knowledgeSignal && mergedSignals.length < 5) {
    mergedSignals.push(knowledgeSignal)
  }

  const programExplanation =
    fallbackReport.divinationBasis.explanation.includes('程序')
      ? fallbackReport.divinationBasis.explanation
      : fullReport.divinationBasis.explanation

  return {
    ...fullReport,
    ...(knowledgeReferences.length > 0 ? { knowledgeReferences } : {}),
    divinationBasis: {
      ...fullReport.divinationBasis,
      coreSignals: mergedSignals.slice(0, 5),
      explanation:
        fullReport.divinationBasis.explanation.includes('程序')
          ? fullReport.divinationBasis.explanation
          : `${fullReport.divinationBasis.explanation}${programExplanation.includes('程序') ? programExplanation.slice(programExplanation.indexOf('程序')) : ''}`,
    },
    timeline: {
      ...fullReport.timeline,
      // 免费版七天窗口优先保留程序应期耦合文案
      sevenDays:
        fallbackReport.timeline.sevenDays.includes('用神') ||
        fallbackReport.timeline.sevenDays.includes('动爻')
          ? fallbackReport.timeline.sevenDays
          : fullReport.timeline.sevenDays,
    },
  }
}

const createFreeReport = (fullReport: ConsultationReport): ConsultationReport => {
  const preferred = displayChartSignals(fullReport.divinationBasis.coreSignals)
  const freeSignals =
    preferred.length > 0
      ? Array.from(
          new Set([...preferred.slice(0, 2), fullReport.divinationBasis.methodLabel]),
        ).slice(0, 3)
      : [fullReport.divinationBasis.methodLabel]

  const sanitizeFreeProse = (value: string): string => sanitizeDisplayProse(value)

  const freeExplanation = (() => {
    if (!keepsProgramExplanation(fullReport.divinationBasis.explanation)) {
      return '免费版提供核心方向与程序盘面摘要，完整术数依据解锁后查看。'
    }
    const explanation = sanitizeFreeProse(fullReport.divinationBasis.explanation)
    if (!explanation) {
      return '免费版提供核心方向与程序盘面摘要，完整术数依据解锁后查看。'
    }
    const programStart = explanation.indexOf('程序')
    // 免费版优先保留程序线索（含议题消歧），避免被开场白截断
    const snippet =
      programStart >= 0 ? explanation.slice(programStart, programStart + 160) : explanation.slice(0, 160)
    const truncated = programStart >= 0
      ? explanation.length > programStart + 160
      : explanation.length > 160
    return `${snippet}${truncated ? '…' : ''}免费版保留程序盘面摘要，完整术数依据解锁后查看。`
  })()

  const conclusion =
    sanitizeFreeProse(fullReport.summary.conclusion) ||
    '当前摘要以程序盘面线索为主，完整结论解锁后查看。'

  return {
    summary: {
      ...fullReport.summary,
      title: sanitizeFreeProse(fullReport.summary.title) || fullReport.divinationBasis.methodLabel,
      conclusion,
    },
    divinationBasis: {
      ...fullReport.divinationBasis,
      coreSignals: freeSignals,
      explanation: freeExplanation,
    },
    situation: {
      currentState: sanitizeFreeProse(fullReport.situation.currentState),
      hiddenFactors: fullReport.situation.hiddenFactors
        .map(sanitizeFreeProse)
        .filter(Boolean)
        .slice(0, 1),
      opportunity: sanitizeFreeProse(fullReport.situation.opportunity),
      obstacle: (() => {
        const obstacle = sanitizeFreeProse(fullReport.situation.obstacle)
        return obstacle ? `${obstacle}（完整风险拆解解锁后查看。）` : '完整风险拆解解锁后查看。'
      })(),
    },
    riskWarnings: fullReport.riskWarnings.map(sanitizeFreeProse).filter(Boolean).slice(0, 1),
    actionPlan: {
      immediate: fullReport.actionPlan.immediate.map(sanitizeFreeProse).filter(Boolean).slice(0, 1),
      shortTerm: fullReport.actionPlan.shortTerm.map(sanitizeFreeProse).filter(Boolean).slice(0, 1),
      avoid: fullReport.actionPlan.avoid.map(sanitizeFreeProse).filter(Boolean).slice(0, 1),
    },
    timeline: {
      sevenDays:
        sanitizeFreeProse(fullReport.timeline.sevenDays) ||
        '七天窗口以程序盘面线索为准，完整节奏解锁后查看。',
      thirtyDays: '完整三十天节奏与后续窗口解锁后查看。',
      ninetyDays: '完整九十天趋势与长期判断解锁后查看。',
    },
    followUpSuggestions: fullReport.followUpSuggestions
      .map(sanitizeFreeProse)
      .filter(Boolean)
      .slice(0, 1),
  }
}

/** 测试/对账用：与 createConsultationThread 同源免费报告投影 */
export const buildFreeReportForTest = createFreeReport


const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => typeof item === 'string' && hasSubstantialChartText(item.trim()))

const isString = (value: unknown): value is string =>
  typeof value === 'string' && hasSubstantialChartText(value.trim())

const isConsultationMethod = (value: unknown): value is ConsultationMethod =>
  value === 'liuyao' || value === 'qimen' || value === 'bazi' || value === 'zhougong' || value === 'palmistry'

const cleanJsonText = (raw: string): string => {
  const trimmed = raw.trim()
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)

  return (fenceMatch?.[1] ?? trimmed).trim()
}

export const parseReportJson = (raw: string, expectedMethod?: ConsultationMethod): ConsultationReport | null => {
  try {
    const parsed: unknown = JSON.parse(cleanJsonText(raw))

    if (!isRecord(parsed)) {
      return null
    }

    const { summary, divinationBasis, situation, riskWarnings, actionPlan, timeline, followUpSuggestions } = parsed

    if (!isRecord(summary) || !isString(summary.title) || !isString(summary.conclusion)) {
      return null
    }

    if (summary.confidence !== '偏强' && summary.confidence !== '中等' && summary.confidence !== '需观察') {
      return null
    }

    if (
      !isRecord(divinationBasis) ||
      !isConsultationMethod(divinationBasis.method) ||
      (expectedMethod !== undefined && divinationBasis.method !== expectedMethod) ||
      !isString(divinationBasis.methodLabel) ||
      (expectedMethod !== undefined && divinationBasis.methodLabel !== methodLabel(expectedMethod)) ||
      !isStringArray(divinationBasis.coreSignals) ||
      !isString(divinationBasis.explanation)
    ) {
      return null
    }

    if (
      !isRecord(situation) ||
      !isString(situation.currentState) ||
      !isStringArray(situation.hiddenFactors) ||
      !isString(situation.opportunity) ||
      !isString(situation.obstacle)
    ) {
      return null
    }

    if (!isStringArray(riskWarnings) || !isRecord(actionPlan)) {
      return null
    }

    if (
      !isStringArray(actionPlan.immediate) ||
      !isStringArray(actionPlan.shortTerm) ||
      !isStringArray(actionPlan.avoid)
    ) {
      return null
    }

    if (
      !isRecord(timeline) ||
      !isString(timeline.sevenDays) ||
      !isString(timeline.thirtyDays) ||
      !isString(timeline.ninetyDays)
    ) {
      return null
    }

    if (!isStringArray(followUpSuggestions)) {
      return null
    }

    return {
      summary: {
        title: sanitizeDisplayProse(summary.title),
        conclusion: sanitizeConsultationSummary(summary.conclusion),
        confidence: summary.confidence,
      },
      divinationBasis: {
        method: divinationBasis.method,
        methodLabel: divinationBasis.methodLabel,
        coreSignals: (() => {
          const sanitized = sanitizeBasisSignals(divinationBasis.coreSignals, 5)
          return sanitized.length > 0 ? sanitized : [divinationBasis.methodLabel]
        })(),
        explanation: sanitizeConsultationSummary(divinationBasis.explanation),
      },
      situation: {
        currentState: sanitizeConsultationSummary(situation.currentState),
        hiddenFactors: situation.hiddenFactors.map(sanitizeConsultationSummary).filter(Boolean),
        opportunity: sanitizeConsultationSummary(situation.opportunity),
        obstacle: sanitizeConsultationSummary(situation.obstacle),
      },
      riskWarnings: riskWarnings.map(sanitizeConsultationSummary).filter(Boolean),
      actionPlan: {
        immediate: actionPlan.immediate.map(sanitizeConsultationSummary).filter(Boolean),
        shortTerm: actionPlan.shortTerm.map(sanitizeConsultationSummary).filter(Boolean),
        avoid: actionPlan.avoid.map(sanitizeConsultationSummary).filter(Boolean),
      },
      timeline: {
        sevenDays: sanitizeConsultationSummary(timeline.sevenDays),
        thirtyDays: sanitizeConsultationSummary(timeline.thirtyDays),
        ninetyDays: sanitizeConsultationSummary(timeline.ninetyDays),
      },
      followUpSuggestions: followUpSuggestions.map(sanitizeConsultationSummary).filter(Boolean),
    }
  } catch {
    return null
  }
}

const BAZI_SKIPPED_REASON = '出生信息不完整或格式无效，暂不生成八字盘'

const createFallbackDivinationData = (intake: ConsultationIntake, method: ConsultationMethod, skippedReason?: string) => {
  const reason = readSubstantialChartString(skippedReason)
  return {
    method,
    generatedAt: Date.now(),
    question: readSubstantialChartString(intake.question) || '咨询问题',
    ...(reason ? { skippedReason: reason } : {}),
  }
}

/** 换法/起盘时合并本机档案出生信息；thread 内合法字段优先，脏日期/性别回退档案 */
const resolveIntakeWithAnonymousBirthProfile = (intake: ConsultationIntake): ConsultationIntake => {
  const profile = getAnonymousBirthProfile()
  if (!profile) return intake

  const birthInfo: ConsultationBirthInfo = {
    ...profile,
    ...intake.birthInfo,
  }

  if (!parseBirthDateTime(birthInfo.birthDate, birthInfo.birthTime)) {
    if (parseBirthDateTime(profile.birthDate, profile.birthTime ?? birthInfo.birthTime)) {
      birthInfo.birthDate = profile.birthDate
      if (profile.birthTime) {
        birthInfo.birthTime = profile.birthTime
      }
    }
  }

  if (!mapGenderForBaZi(birthInfo.gender) && mapGenderForBaZi(profile.gender)) {
    birthInfo.gender = profile.gender
  }

  const substantialBirthPlace = readSubstantialChartString(birthInfo.birthPlace)
  if (substantialBirthPlace) {
    birthInfo.birthPlace = substantialBirthPlace
  } else {
    delete birthInfo.birthPlace
  }

  return {
    ...intake,
    birthInfo,
  }
}

/** 咨询入口清洗：问题须实质文本；背景/关注点拒仅标点空壳 */
export const normalizeConsultationIntake = (intake: ConsultationIntake): ConsultationIntake => {
  const question = readSubstantialChartString(intake.question)
  if (!question) {
    throw new Error('请填写具体咨询问题后再开始')
  }

  const focusAreas = Array.isArray(intake.focusAreas)
    ? Array.from(
        new Set(
          intake.focusAreas
            .map((item) => readSubstantialChartString(item))
            .filter((item): item is string => Boolean(item)),
        ),
      )
    : []

  const birthInfo = intake.birthInfo
    ? (() => {
        const next = { ...intake.birthInfo }
        const place = readSubstantialChartString(next.birthPlace)
        if (place) {
          next.birthPlace = place
        } else {
          delete next.birthPlace
        }
        return next
      })()
    : undefined

  return {
    ...intake,
    question,
    background: readSubstantialChartString(intake.background) ?? '',
    focusAreas,
    ...(birthInfo ? { birthInfo } : {}),
  }
}

const needsBaziBirthReconcile = (thread: ConsultationThread): boolean => {
  if (thread.recommendation.method !== 'bazi') return false
  if (!hasBaziSkippedReason(thread.divinationData)) return false
  const intake = resolveIntakeWithAnonymousBirthProfile(thread.intake)
  return canChartBaZiBirthInfo(intake.birthInfo)
}

/**
 * 档案补全后，对仍带 skippedReason 的八字咨询做同法重排盘。
 * 无待对账状态时直接返回本机 thread。
 */
export const reconcileStaleBaziConsultationThread = async (
  threadId: string,
): Promise<ConsultationThread | null> => {
  const thread = getConsultationThread(threadId)
  if (!thread) return null
  if (!needsBaziBirthReconcile(thread)) return thread
  return switchConsultationMethod(threadId, 'bazi')
}

/** 合并本机档案后，当前 intake 是否已满足八字起盘门槛（用于 UI 补档提示） */
export const canChartBaziConsultationIntake = (intake: ConsultationIntake): boolean =>
  canChartBaZiBirthInfo(resolveIntakeWithAnonymousBirthProfile(intake).birthInfo)

const createDivinationData = (intake: ConsultationIntake, method: ConsultationMethod): unknown => {
  if (method === 'liuyao') {
    const chart = generateHexagram(new Date())
    const useGod = selectUseGod({
      category: intake.category,
      worldYao: chart.worldYao,
      responseYao: chart.responseYao,
      sixRelations: chart.sixRelations,
    })
    const yingQi = suggestYingQiHints({
      movingLines: chart.movingLines,
      dayBranch: chart.dayBranch,
      monthBranch: chart.monthBranch,
      useGodPositions: useGod.yaoPositions,
    })
    return { ...chart, question: readSubstantialChartString(intake.question) || '咨询问题', useGod, yingQi }
  }

  if (method === 'qimen') {
    return generateQiMenChart(new Date(), { category: intake.category })
  }

  if (method === 'bazi') {
    const birthDate = parseBirthDateTime(intake.birthInfo?.birthDate, intake.birthInfo?.birthTime)
    const gender = mapGenderForBaZi(intake.birthInfo?.gender)

    if (!birthDate || !gender) {
      return createFallbackDivinationData(intake, method, BAZI_SKIPPED_REASON)
    }

    return generateBaZiChart({
      name: '用户',
      gender,
      birthDate,
      isLunar: false,
      birthTime: birthDate.getHours(),
      ...(intake.birthInfo?.preciseBirth ? { preciseBirth: intake.birthInfo.preciseBirth } : {}),
    })
  }

  if (method === 'zhougong') {
    const dreamParts = [intake.question, intake.background]
      .map((item) => readSubstantialChartString(item))
      .filter((item): item is string => Boolean(item))
    if (dreamParts.length === 0) {
      return {
        keywords: [],
        categories: [],
        symbolism: [],
        fortune: '',
        dreamDescription: '',
        timestamp: Date.now(),
      }
    }
    return analyzeDream(dreamParts.join('。'))
  }

  if (method === 'palmistry') {
    const substantialFocus = intake.focusAreas
      .map((item) => readSubstantialChartString(item))
      .find(Boolean)
    // 无上传掌图时不伪造四条主线，避免「像图像识别」的假盘；只留可执行 notes
    return {
      method,
      generatedAt: Date.now(),
      question: readSubstantialChartString(intake.question) || '咨询问题',
      lineSummary: '',
      lifeLine: '',
      headLine: '',
      heartLine: '',
      notes: [
        '咨询路径暂无上传掌图，不生成主线识别结果；以下仅按问题语境给出边界提醒（非图像识别）。',
        substantialFocus ?? '先设一个可执行边界再观察反馈',
        '若要做正式图像手相，请走手相页上传分析',
      ].filter((item) => hasSubstantialChartText(item)),
    }
  }

  return createFallbackDivinationData(intake, method)
}

/** 记忆 programHint：跳过盘/空壳盘/报告仅剩空壳污染时从盘面重算，避免旧 fullReport 假信号污染时间线 */
const resolveConsultationMemoryProgramHint = (thread: ConsultationThread): string | undefined => {
  // 空壳盘不写程序线索，避免方法标签冒充已读盘面（跳过八字仍视为可展示）
  if (!hasValidConsultationChartSignal(thread.recommendation.method, thread.divinationData)) {
    return undefined
  }
  const signals = shouldRecomputeRecordSummarySignals(thread)
    ? buildFallbackReport(
        thread.intake,
        thread.recommendation.method,
        thread.divinationData,
      ).divinationBasis.coreSignals
    : thread.fullReport.divinationBasis.coreSignals
  return resolveMemoryProgramHint(signals)
}

export const createConsultationThread = async (intake: ConsultationIntake): Promise<ConsultationThread> => {
  let availableMemories = listMemoryEvents()
  let availableLifeObjects = listLifeObjects()
  if (isMemoryContextEnabled() && isCloudProfileAvailable()) {
    try {
      const [cloudMemories, cloudLifeObjects] = await Promise.all([fetchCloudMemoryEvents(), fetchCloudLifeObjects()])
      availableMemories = mergeMemoryEvents(cloudMemories)
      availableLifeObjects = mergeLifeObjects(cloudLifeObjects)
    } catch { /* 离线时继续使用本机记忆 */ }
  }
  const authorizedMemories = isMemoryContextEnabled() ? selectAuthorizedMemories(availableMemories, intake.category) : []
  const authorizedLifeObjects = isMemoryContextEnabled() ? selectLifeContextObjects(availableLifeObjects, intake.category) : []
  const authorizedContext = [
    ...authorizedLifeObjects.map((item) => ({
      id: item.id,
      title: `${lifeObjectKindLabel(item.kind)}：${item.title}`,
      createdAt: item.occurredAt ?? item.createdAt,
      reason: item.category === intake.category ? '你已授权，且与本次议题一致' : '你已授权作为通用人生背景',
    })),
    ...authorizedMemories.map(({ id, title, createdAt }) => ({ id, title, createdAt, reason: '你已确认并开启了历史引用' })),
  ].sort((left, right) => right.createdAt - left.createdAt).slice(0, 3)
  const intakeWithMemory = authorizedContext.length
    ? { ...intake, background: [intake.background, `用户授权的历史上下文：${authorizedContext.map((event) => event.title).join('；')}`].filter(Boolean).join('\n') }
    : intake
  const resolvedIntake = resolveIntakeWithAnonymousBirthProfile(normalizeConsultationIntake(intakeWithMemory))
  const prefs = getConsultationPreferences()
  const recommendation = recommendMethod(resolvedIntake, prefs)
  const divinationData = createDivinationData(resolvedIntake, recommendation.method)
  const fallbackReport = buildFallbackReport(resolvedIntake, recommendation.method, divinationData)
  let fullReport = fallbackReport
  let knowledgeRetrieval: KnowledgeRetrievalTrace | null = null
  let orchestration: ConsultationOrchestratorResult | null = null
  const useFallbackReportOnly = shouldUseFallbackReportOnly(recommendation.method, divinationData)

  // 跳过盘/空壳盘不采纳 AI，避免冲掉兜底并混入幻觉盘面信号
  if (!useFallbackReportOnly) {
    if (!isConsultationOrchestratorCandidateEnabled()) {
      try {
        knowledgeRetrieval = await retrieveKnowledgeCandidates({
          query: resolvedIntake.question,
          method: recommendation.method,
          programSignals: fallbackReport.divinationBasis.coreSignals,
        })
      } catch (error) {
        console.warn('知识检索候选失败，继续使用确定性知识主题:', error)
        knowledgeRetrieval = null
      }
    }
    try {
      const prompt = buildConsultationReportPrompt(resolvedIntake, recommendation.method, divinationData, knowledgeRetrieval)
      if (isConsultationOrchestratorCandidateEnabled()) {
        try {
          orchestration = await runConsultationOrchestrator({
            requestId: createId('request_'), taskType: 'consultation_report', method: recommendation.method,
            query: resolvedIntake.question, prompt, programEvidence: fallbackReport.divinationBasis.coreSignals,
            authorizedMemoryRefs: authorizedContext.map(({ id, title }) => ({ id, title })),
          })
        } catch (error) {
          console.warn('C4 编排候选失败，回退既有生成链路:', error)
        }
      }
      const rawReport = orchestration?.rawOutput || await getTextAnalysis(prompt)
      const aiReport = parseReportJson(rawReport, recommendation.method)

      if (aiReport) {
        fullReport = aiReport
      } else {
        console.warn('AI咨询报告 JSON 校验失败，使用本地兜底报告')
      }
    } catch (error) {
      console.warn('AI咨询报告生成失败，使用本地兜底报告:', error)
    }
  }

  const now = Date.now()
  const reportWithProgram = useFallbackReportOnly
    ? fallbackReport
    : mergeProgramBasis(fullReport, fallbackReport)
  recordMethodQualityOutcome(recommendation.method, {
    fallback: fullReport === fallbackReport,
    deterministic: filterChartProgramSignals(reportWithProgram.divinationBasis.coreSignals).length > 0,
    blankRejected: useFallbackReportOnly && !hasValidConsultationChartSignal(recommendation.method, divinationData),
  })
  const thread: ConsultationThread = {
    id: createId('thread_'),
    intake: resolvedIntake,
    recommendation,
    divinationData,
    freeReport: createFreeReport(reportWithProgram),
    fullReport: reportWithProgram,
    isUnlocked: false,
    followUpsRemaining: 1,
    messages: [],
    createdAt: now,
    updatedAt: now,
    ...(authorizedContext.length ? { usedMemoryEvents: authorizedContext } : {}),
    ...(knowledgeRetrieval ? {
      knowledgeRetrieval: {
        ...knowledgeRetrieval,
        results: knowledgeRetrieval.results.map(({ excerpt, ...result }) => {
          void excerpt
          return result
        }),
      },
    } : {}),
    ...(orchestration ? {
      orchestration: {
        runId: orchestration.runId,
        status: orchestration.status,
        policyVersion: orchestration.policyVersion,
        evidence: orchestration.evidence,
        trace: orchestration.trace.map(({ evidenceRefs, ...step }) => {
          void evidenceRefs
          return step
        }),
        usage: orchestration.usage,
        quality: orchestration.quality,
      },
    } : {}),
  }

  if (!saveConsultationThread(thread)) {
    throw new Error('保存咨询失败，请检查浏览器存储权限后重试')
  }

  try {
    const programHint = resolveConsultationMemoryProgramHint(thread)
    appendMemoryEvent({
      threadId: thread.id,
      category: resolvedIntake.category,
      method: recommendation.method,
      title:
        sanitizeDisplayProse(fullReport.summary.title) ||
        sanitizeDisplayProse(resolvedIntake.question.slice(0, 24)) ||
        '咨询记录',
      createdAt: now,
      ...(programHint ? { programHint } : {}),
    })
  } catch (error) {
    console.warn('写入匿名记忆时间线失败:', error)
  }

  try {
    const currentPrefs = getConsultationPreferences()
    saveConsultationPreferences({
      ...currentPrefs,
      lastCategory: resolvedIntake.category,
      lastMethod: recommendation.method,
    })
  } catch (error) {
    console.warn('写入匿名咨询偏好失败:', error)
  }

  if (shouldSyncConsultationThread(thread)) {
    void syncCreatedConsultationRecord(thread)
  }

  return thread
}

export const switchConsultationMethod = async (
  threadId: string,
  method: ConsultationMethod,
): Promise<ConsultationThread | null> => {
  const thread = getConsultationThread(threadId)
  if (!thread) return null

  const isSameMethodReconcile = thread.recommendation.method === method && needsBaziBirthReconcile(thread)
  if (thread.recommendation.method === method && !isSameMethodReconcile) return thread

  const previous = thread.recommendation
  const chosenAlternative = previous.alternatives.find((item) => item.method === method)
  const recommendation = isSameMethodReconcile
    ? previous
    : {
        method,
        label: methodLabel(method),
        reason: chosenAlternative?.reason ?? `你已手动切换为${methodLabel(method)}，将按该方法重新生成本地盘面与报告。`,
        alternatives: [
          {
            method: previous.method,
            label: previous.label,
            reason: `切回原推荐的${previous.label}。`,
          },
          ...previous.alternatives.filter((item) => item.method !== method),
        ].slice(0, 2),
      }

  const intake = resolveIntakeWithAnonymousBirthProfile(thread.intake)
  const divinationData = createDivinationData(intake, method)
  const fallbackReport = buildFallbackReport(intake, method, divinationData)
  let fullReport = fallbackReport
  let orchestration: ConsultationOrchestratorResult | null = null
  const useFallbackReportOnly = shouldUseFallbackReportOnly(method, divinationData)

  if (!useFallbackReportOnly) {
    try {
      const prompt = buildConsultationReportPrompt(intake, method, divinationData)
      if (isConsultationOrchestratorCandidateEnabled()) {
        try {
          orchestration = await runConsultationOrchestrator({
            requestId: createId('request_'), taskType: 'consultation_report', method,
            query: intake.question, prompt, programEvidence: fallbackReport.divinationBasis.coreSignals,
            authorizedMemoryRefs: (thread.usedMemoryEvents ?? []).map(({ id, title }) => ({ id, title })),
          })
        } catch (error) {
          console.warn('切换方法的 C4 编排候选失败，回退既有生成链路:', error)
        }
      }
      const rawReport = orchestration?.rawOutput || await getTextAnalysis(prompt)
      const aiReport = parseReportJson(rawReport, method)
      if (aiReport) {
        fullReport = aiReport
      } else {
        console.warn('切换方法后 AI 报告校验失败，使用本地兜底报告')
      }
    } catch (error) {
      console.warn('切换方法后 AI 报告生成失败，使用本地兜底报告:', error)
    }
  }

  const now = Date.now()
  const reportWithProgram = useFallbackReportOnly
    ? fallbackReport
    : mergeProgramBasis(fullReport, fallbackReport)
  recordMethodQualityOutcome(method, {
    fallback: fullReport === fallbackReport,
    deterministic: filterChartProgramSignals(reportWithProgram.divinationBasis.coreSignals).length > 0,
    blankRejected: useFallbackReportOnly && !hasValidConsultationChartSignal(method, divinationData),
  })

  const shouldAbortSwitchPersist = (candidate: ConsultationThread): boolean =>
    candidate.recommendation.method !== thread.recommendation.method ||
    (isSameMethodReconcile && !needsBaziBirthReconcile(candidate)) ||
    // 跨法换盘等待期间若已有追问落盘，放弃覆盖，避免清空未 sync 的 messages
    (!isSameMethodReconcile && candidate.messages.length > thread.messages.length)

  const buildSwitchPersistThread = (base: ConsultationThread): ConsultationThread => ({
    ...base,
    intake,
    recommendation,
    divinationData,
    freeReport: createFreeReport(reportWithProgram),
    fullReport: reportWithProgram,
    ...(orchestration ? {
      orchestration: {
        runId: orchestration.runId, status: orchestration.status, policyVersion: orchestration.policyVersion,
        evidence: orchestration.evidence,
        trace: orchestration.trace.map(({ evidenceRefs, ...step }) => {
          void evidenceRefs
          return step
        }),
        usage: orchestration.usage, quality: orchestration.quality,
      },
    } : { orchestration: undefined }),
    // 换方法后报告与盘面重生，清空旧追问避免方法/盘面不一致；同法补档重排保留追问
    messages: isSameMethodReconcile ? base.messages : [],
    followUpsRemaining: isSameMethodReconcile
      ? base.followUpsRemaining
      : base.isUnlocked
        ? Math.max(base.followUpsRemaining, 3)
        : 1,
    updatedAt: Math.max(now, base.updatedAt),
  })

  // AI 等待期间用户可能已解锁；落盘前重读本机，避免把 isUnlocked 打回 false
  const latest = getConsultationThread(threadId)
  if (!latest) return null
  if (shouldAbortSwitchPersist(latest)) {
    return latest
  }

  // read→save 窗口内可能并发解锁；落盘前再读一次并取较新 updatedAt
  const freshest = getConsultationThread(threadId)
  if (!freshest) return null
  if (shouldAbortSwitchPersist(freshest)) {
    return freshest
  }

  const updatedThread = buildSwitchPersistThread(freshest)

  if (!saveConsultationThread(updatedThread)) {
    return null
  }

  try {
    const programHint = resolveConsultationMemoryProgramHint(updatedThread)
    appendMemoryEvent({
      id: `mem_switch_${updatedThread.id}_${now}`,
      threadId: updatedThread.id,
      category: updatedThread.intake.category,
      method,
      title: isSameMethodReconcile
        ? '补全出生信息后重排八字'
        : `切换方法：${methodLabel(method)}`,
      createdAt: now,
      ...(programHint ? { programHint } : {}),
    })
  } catch (error) {
    console.warn('切换方法后写入记忆时间线失败:', error)
  }

  try {
    const currentPrefs = getConsultationPreferences()
    saveConsultationPreferences({
      ...currentPrefs,
      lastCategory: thread.intake.category,
      lastMethod: method,
    })
  } catch (error) {
    console.warn('切换方法后写入匿名咨询偏好失败:', error)
  }

  if (shouldSyncConsultationThread(updatedThread)) {
    if (updatedThread.isUnlocked) {
      void syncUnlockedConsultationRecord(updatedThread)
    } else {
      void syncCreatedConsultationRecord(updatedThread)
    }
  }
  return updatedThread
}

export const unlockConsultationThread = (threadId: string): ConsultationThread | null => {
  const thread = getConsultationThread(threadId)

  if (!thread) {
    return null
  }

  // 档案已可起盘但同法对账尚未完成：拒收解锁，避免把旧 skipped 报告 sync 上云
  if (needsBaziBirthReconcile(thread)) {
    return null
  }

  const now = Date.now()

  // 落盘前重读本机：换法/追问可能已完成，避免用旧 method/盘面/messages 覆盖新状态
  const freshest = getConsultationThread(threadId)
  if (!freshest || needsBaziBirthReconcile(freshest)) {
    return null
  }

  const useFallbackReportOnly = shouldUseFallbackReportOnly(
    freshest.recommendation.method,
    freshest.divinationData,
  )
  const intake = resolveIntakeWithAnonymousBirthProfile(freshest.intake)
  const fallbackReport = buildFallbackReport(
    intake,
    freshest.recommendation.method,
    freshest.divinationData,
  )
  const sanitizedReports = useFallbackReportOnly
    ? {
        fullReport: fallbackReport,
        freeReport: createFreeReport(fallbackReport),
      }
    : shouldRecomputeRecordSummarySignals(freshest) ||
        // 解锁前 free 可能已洗净，仍须检查 full 面空壳，避免脏 coreSignals 随解锁 sync
        shouldRecomputeRecordSummarySignals({ ...freshest, isUnlocked: true })
      ? (() => {
          // 有效盘面但报告仅剩空壳污染：只重写依据，保留 AI 叙事正文
          const patchBasis = (report: ConsultationReport): ConsultationReport => ({
            ...report,
            divinationBasis: {
              ...report.divinationBasis,
              coreSignals: fallbackReport.divinationBasis.coreSignals,
              explanation: fallbackReport.divinationBasis.explanation,
            },
          })
          const fullReport = patchBasis(freshest.fullReport)
          return {
            fullReport,
            freeReport: createFreeReport(fullReport),
          }
        })()
      : {
          fullReport: freshest.fullReport,
          freeReport: freshest.freeReport,
        }

  const updatedThread: ConsultationThread = {
    ...freshest,
    ...sanitizedReports,
    isUnlocked: true,
    followUpsRemaining: Math.max(freshest.followUpsRemaining, 3),
    updatedAt: Math.max(now, freshest.updatedAt),
  }

  const saved = saveConsultationThread(updatedThread)
  if (saved && shouldSyncConsultationThread(updatedThread)) {
    void syncUnlockedConsultationRecord(updatedThread)
  }
  return saved ? updatedThread : null
}

const buildFollowUpProgramClue = (
  divinationData: unknown,
  method: ConsultationMethod,
  category?: ConsultationCategory,
): string => {
  if (!isRecord(divinationData)) return ''

  if (method === 'liuyao') {
    const useGod = isRecord(divinationData.useGod) ? divinationData.useGod : null
    const parts: string[] = []
    if (useGod && hasValidUseGodSignal(useGod)) {
      const relation = readSubstantialChartString(useGod.relation)
      if (relation) {
        parts.push(`用神取${relation}（${getUseGodRelationGloss(relation, category)}）`)
      }
    }
    const yingQi = isRecord(divinationData.yingQi) ? divinationData.yingQi : null
    if (yingQi) {
      const window = readSubstantialChartString(yingQi.primaryWindow)
      const reasons = Array.isArray(yingQi.reasons) ? yingQi.reasons : []
      const cleanedReasons = reasons
        .map((item) => readSubstantialChartString(item))
        .filter((item): item is string => Boolean(item))
      if (window && cleanedReasons.length > 0 && cleanedReasons.length === reasons.length) {
        parts.push(`应期窗口优先看${window}`)
      }
    }
    const firstChanged = firstLineRelationLabel(divinationData.changedRelations)
    if (firstChanged) {
      parts.push(`变爻关系：${firstChanged}`)
    }
    const firstMoving = firstLineRelationLabel(divinationData.movingRelations)
    if (firstMoving) {
      parts.push(`动爻日辰：${firstMoving}`)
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
      if (worldRelation && responseRelation) {
        parts.push(`世应六亲世${worldRelation}·应${responseRelation}`)
      } else if (worldRelation) {
        parts.push(`世爻六亲${worldRelation}`)
      }
    }
    const sixSpirits = Array.isArray(divinationData.sixSpirits) ? divinationData.sixSpirits : null
    if (sixSpirits && hasValidSixSpiritStrings(sixSpirits)) {
      const firstSpirit = sixSpirits
        .map((item) => readSubstantialChartString(item))
        .find((item): item is string => Boolean(item))
      if (firstSpirit) {
        parts.push(`六神初爻${firstSpirit}（气氛辅助）`)
      }
    }
    const worldResponseRelation = findLiuyaoWorldResponseRelation({
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
    })
    if (worldResponseRelation) {
      parts.push(
        worldResponseRelation.kind === '六冲'
          ? `世${worldResponseRelation.worldBranch}应${worldResponseRelation.responseBranch}六冲（先降压对齐再试探）`
          : worldResponseRelation.kind === '六害'
            ? `世${worldResponseRelation.worldBranch}应${worldResponseRelation.responseBranch}六害（先降压对齐再试探）`
            : worldResponseRelation.kind === '相刑'
              ? `世${worldResponseRelation.worldBranch}应${worldResponseRelation.responseBranch}相刑（先降压对齐再试探）`
              : `世${worldResponseRelation.worldBranch}应${worldResponseRelation.responseBranch}六合（先小范围确认再加码）`,
      )
    }
    const useGodRecord = isRecord(divinationData.useGod) ? divinationData.useGod : null
    const kongWang = findLiuyaoKongWang({
      dayGanZhi: readSubstantialChartString(divinationData.dayGanZhi),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (kongWang) {
      parts.push(
        `${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}落空（空亡象，先验证再加压）`,
      )
    }
    const monthPo = findLiuyaoMonthPo({
      monthBranch:
        readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (monthPo) {
      parts.push(
        `${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月${monthPo.monthBranch}冲（月破象，先稳住再加压）`,
      )
    }
    const dayPo = findLiuyaoDayPo({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (dayPo) {
      parts.push(
        `${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日${dayPo.dayBranch}冲（日破象，先稳住再加压）`,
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
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (huaJinTui) {
      parts.push(
        huaJinTui.kind === '化进'
          ? `${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}（化进象，可小步加压验证）`
          : `${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}（化退象，先稳住再加压）`,
      )
    }
    const dayHai = findLiuyaoDayHai({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (dayHai) {
      parts.push(
        `${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日${dayHai.dayBranch}害（日害象，先降压对齐再试探）`,
      )
    }
    const monthHai = findLiuyaoMonthHai({
      monthBranch:
        readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (monthHai) {
      parts.push(
        `${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月${monthHai.monthBranch}害（月害象，先降压对齐再试探）`,
      )
    }
    const dayXing = findLiuyaoDayXing({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (dayXing) {
      parts.push(
        `${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日${dayXing.dayBranch}刑（日刑象，先降压对齐再试探）`,
      )
    }
    const monthXing = findLiuyaoMonthXing({
      monthBranch:
        readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (monthXing) {
      parts.push(
        `${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月${monthXing.monthBranch}刑（月刑象，先降压对齐再试探）`,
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
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (sanHe) {
      parts.push(
        `${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}·日${sanHe.dayBranch}·月${sanHe.monthBranch}成${sanHe.label}（三合象，先小范围确认再加码）`,
      )
    }
    const dayBanHe = findLiuyaoDayBanHe({
      dayBranch: readSubstantialChartString(divinationData.dayBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (dayBanHe) {
      parts.push(
        `${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日${dayBanHe.dayBranch}半合（日半合象，先小范围确认再加码）`,
      )
    }
    const monthBanHe = findLiuyaoMonthBanHe({
      monthBranch:
        readSubstantialChartString(divinationData.monthBranch),
      worldYao: typeof divinationData.worldYao === 'number' ? divinationData.worldYao : undefined,
      responseYao:
        typeof divinationData.responseYao === 'number' ? divinationData.responseYao : undefined,
      yaoBranches: readYaoBranches(divinationData.yaoBranches),
      useGodYaoPositions:
        useGodRecord && Array.isArray(useGodRecord.yaoPositions)
          ? useGodRecord.yaoPositions.filter((item): item is number => typeof item === 'number')
          : undefined,
    })
    if (monthBanHe) {
      parts.push(
        `${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月${monthBanHe.monthBranch}半合（月半合象，先小范围确认再加码）`,
      )
    }
    return parts.length > 0 ? `盘面程序线索：${parts.join('；')}。` : ''
  }

  if (method === 'bazi') {
    const skippedReason = readBaziSkippedReason(divinationData)
    if (skippedReason) {
      return `盘面程序线索：八字排盘已跳过（${sanitizeDisplayProse(skippedReason) || '出生信息不完整'}），请先补全出生信息。`
    }
    const dayMaster = readDayMasterStem(divinationData.dayMaster)
    const strengthLabel = readDayMasterStrengthLabel(divinationData.dayMasterStrength)
    const roots = isRecord(divinationData.dayMasterRoots) && hasValidDayMasterRootsSignal(divinationData.dayMasterRoots)
      ? divinationData.dayMasterRoots
      : null
    const parts: string[] = []
    if (dayMaster && strengthLabel) {
      parts.push(`日主${dayMaster}（${strengthLabel}）`)
    } else {
      if (dayMaster) parts.push(`日主${dayMaster}`)
      if (strengthLabel) parts.push(`强弱判为${strengthLabel}`)
    }
    const monthTenGod = readMonthTenGod(divinationData.tenGods)
    if (monthTenGod) {
      parts.push(`月柱十神${monthTenGod}（${tenGodRoleGloss(monthTenGod, category)}）`)
    }
    if (roots && typeof roots.hasRoot === 'boolean') {
      parts.push(roots.hasRoot ? '日主有通根' : '日主未见通根')
    }
    const monthStage = readMonthTwelveStage(divinationData.twelveStages)
    if (monthStage) parts.push(`月令长生${monthStage}`)
    const dayNaYin = readDayNaYin(divinationData.naYin)
    if (dayNaYin) parts.push(`日柱纳音${dayNaYin}`)
    const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
      readNamedPillarBranch(divinationData, pillar)
    const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
    const dayMonthRelation = findBaziDayMonthRelation({
      dayBranch: readPillarBranch('day'),
      monthBranch: readPillarBranch('month'),
    })
    if (dayMonthRelation) {
      parts.push(
        dayMonthRelation.kind === '六冲'
          ? `日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}六冲（先降压对齐再调整）`
          : dayMonthRelation.kind === '六害'
            ? `日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}六害（先降压对齐再调整）`
            : dayMonthRelation.kind === '相刑'
              ? `日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}相刑（先降压对齐再调整）`
              : dayMonthRelation.kind === '半合'
                ? `日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}半合（先小范围确认再加码）`
                : `日${dayMonthRelation.dayBranch}月${dayMonthRelation.monthBranch}六合（先小范围确认再加码）`,
      )
    }
    const dayHourRelation = findBaziDayHourRelation({
      dayBranch: readPillarBranch('day'),
      hourBranch: readPillarBranch('hour'),
    })
    if (dayHourRelation) {
      parts.push(
        dayHourRelation.kind === '六冲'
          ? `日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}六冲（先降压对齐再调整）`
          : dayHourRelation.kind === '六害'
            ? `日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}六害（先降压对齐再调整）`
            : dayHourRelation.kind === '相刑'
              ? `日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}相刑（先降压对齐再调整）`
              : dayHourRelation.kind === '半合'
                ? `日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}半合（先小范围确认再加码）`
                : `日${dayHourRelation.dayBranch}时${dayHourRelation.hourBranch}六合（先小范围确认再加码）`,
      )
    }
    const dayYearRelation = findBaziDayYearRelation({
      dayBranch: readPillarBranch('day'),
      yearBranch: readPillarBranch('year'),
    })
    if (dayYearRelation) {
      parts.push(
        dayYearRelation.kind === '六冲'
          ? `日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}六冲（先降压对齐再调整）`
          : dayYearRelation.kind === '六害'
            ? `日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}六害（先降压对齐再调整）`
            : dayYearRelation.kind === '相刑'
              ? `日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}相刑（先降压对齐再调整）`
              : dayYearRelation.kind === '半合'
                ? `日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}半合（先小范围确认再加码）`
                : `日${dayYearRelation.dayBranch}年${dayYearRelation.yearBranch}六合（先小范围确认再加码）`,
      )
    }
    const monthHourRelation = findBaziMonthHourRelation({
      monthBranch: readPillarBranch('month'),
      hourBranch: readPillarBranch('hour'),
    })
    if (monthHourRelation) {
      parts.push(
        monthHourRelation.kind === '六冲'
          ? `月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}六冲（先降压对齐再调整）`
          : monthHourRelation.kind === '六害'
            ? `月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}六害（先降压对齐再调整）`
            : monthHourRelation.kind === '相刑'
              ? `月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}相刑（先降压对齐再调整）`
              : monthHourRelation.kind === '半合'
                ? `月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}半合（先小范围确认再加码）`
                : `月${monthHourRelation.monthBranch}时${monthHourRelation.hourBranch}六合（先小范围确认再加码）`,
      )
    }
    const yearMonthRelation = findBaziYearMonthRelation({
      yearBranch: readPillarBranch('year'),
      monthBranch: readPillarBranch('month'),
    })
    if (yearMonthRelation) {
      parts.push(
        yearMonthRelation.kind === '六冲'
          ? `年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}六冲（先降压对齐再调整）`
          : yearMonthRelation.kind === '六害'
            ? `年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}六害（先降压对齐再调整）`
            : yearMonthRelation.kind === '相刑'
              ? `年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}相刑（先降压对齐再调整）`
              : yearMonthRelation.kind === '半合'
                ? `年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}半合（先小范围确认再加码）`
                : `年${yearMonthRelation.yearBranch}月${yearMonthRelation.monthBranch}六合（先小范围确认再加码）`,
      )
    }
    const yearHourRelation = findBaziYearHourRelation({
      yearBranch: readPillarBranch('year'),
      hourBranch: readPillarBranch('hour'),
    })
    if (yearHourRelation) {
      parts.push(
        yearHourRelation.kind === '六冲'
          ? `年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}六冲（先降压对齐再调整）`
          : yearHourRelation.kind === '六害'
            ? `年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}六害（先降压对齐再调整）`
            : yearHourRelation.kind === '相刑'
              ? `年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}相刑（先降压对齐再调整）`
              : yearHourRelation.kind === '半合'
                ? `年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}半合（先小范围确认再加码）`
                : `年${yearHourRelation.yearBranch}时${yearHourRelation.hourBranch}六合（先小范围确认再加码）`,
      )
    }
    const kongWang = findBaziKongWang({
      dayGanZhi: readDayGanZhi(),
      yearBranch: readPillarBranch('year'),
      monthBranch: readPillarBranch('month'),
      hourBranch: readPillarBranch('hour'),
    })
    if (kongWang) {
      parts.push(
        `${baziKongWangPillarLabel(kongWang.pillar)}支${kongWang.branch}落空（空亡象，先验证再加压）`,
      )
    }
    return parts.length > 0 ? `盘面程序线索：${parts.join('，')}。` : ''
  }

  if (method === 'qimen') {
    const parts: string[] = []
    const usefulGod = readQimenUsefulGod(divinationData.usefulGod)
    const dutyDoor = readQimenDutyDoor(divinationData.dutyDoor)
    const dutyChief = readQimenDutyChief(divinationData.dutyChief)
    const zhiShiPalace = readQimenZhiShiPalace(divinationData.zhiShiPalace)
    const zhiFuPalace = readQimenZhiFuPalace(divinationData.zhiFuPalace)
    if (usefulGod) {
      parts.push(
        `用神宫启发式看${usefulGod.relationHint}在${usefulGod.palacePosition}宫（${usefulGod.direction}；${usefulDoorGloss(usefulGod.relationHint, category)}）`,
      )
    }
    if (dutyDoor) {
      parts.push(
        zhiShiPalace != null ? `值使门${dutyDoor}（${zhiShiPalace}宫）` : `值使门${dutyDoor}`,
      )
    } else if (zhiShiPalace != null) {
      parts.push(`值使落${zhiShiPalace}宫`)
    }
    if (dutyChief) {
      parts.push(
        zhiFuPalace != null ? `值符星${dutyChief}（${zhiFuPalace}宫）` : `值符星${dutyChief}`,
      )
    } else if (zhiFuPalace != null) {
      parts.push(`值符落${zhiFuPalace}宫`)
    }
    const bureauLabel = readQimenBureauLabel(divinationData)
    if (bureauLabel) {
      parts.push(bureauLabel)
    }
    if (Array.isArray(divinationData.palaces)) {
      const palaceLites = toQimenPalaceLites(divinationData.palaces)
      const fuYin = findQimenFuYinPalace(palaceLites)
      const fuYinLabel = fuYin ? formatQimenPalaceLabel(fuYin) : null
      if (fuYinLabel) {
        parts.push(`${fuYinLabel}天地盘同干（伏吟象，先换入口再加压）`)
      }
      const fanYin = findQimenFanYinPalace(palaceLites)
      const fanYinLabel = fanYin ? formatQimenFanYinLabel(fanYin) : null
      if (fanYinLabel) {
        parts.push(`${fanYinLabel}（反吟象，先降压换入口再试探）`)
      }
      const doorPressure = findQimenDoorPressure(palaceLites, {
        dutyDoor: dutyDoor ?? undefined,
        zhiShiPalace: zhiShiPalace ?? undefined,
      })
      if (doorPressure) {
        const palaceName = formatQimenPalaceLabel(doorPressure.palace)
        if (palaceName) {
          parts.push(`${doorPressure.door}临${palaceName}（门迫象，先放缓加压再换入口）`)
        }
      }
      const starPressure = findQimenStarPressure(palaceLites, {
        dutyChief: dutyChief ?? undefined,
        zhiFuPalace: zhiFuPalace ?? undefined,
      })
      if (starPressure) {
        const palaceName = formatQimenPalaceLabel(starPressure.palace)
        if (palaceName) {
          parts.push(`${starPressure.star}临${palaceName}（星迫象，先降压换策略口再试探）`)
        }
      }
      const kongWang = findQimenHourKongWang({
        xunShou: readSubstantialChartString(divinationData.xunShou),
        hourGanZhi: readSubstantialChartString(divinationData.hour),
      })
      if (kongWang) {
        parts.push(
          `时支${kongWang.hourBranch}落${kongWang.xunShou}旬空（空亡象，先验证再加压）`,
        )
      }
      const jiXing = findQimenJiXing(palaceLites, {
        usefulGodPalace: usefulGod?.palacePosition,
        zhiShiPalace: zhiShiPalace ?? undefined,
        zhiFuPalace: zhiFuPalace ?? undefined,
      })
      if (jiXing) {
        const palaceName = formatQimenPalaceLabel(jiXing.palace)
        if (palaceName) {
          parts.push(`天盘${jiXing.stem}临${palaceName}（击刑象，先降压换入口再试探）`)
        }
      }
      const ruMu = findQimenRuMu(palaceLites, {
        usefulGodPalace: usefulGod?.palacePosition,
        zhiShiPalace: zhiShiPalace ?? undefined,
        zhiFuPalace: zhiFuPalace ?? undefined,
      })
      if (ruMu) {
        const palaceName = formatQimenPalaceLabel(ruMu.palace)
        if (palaceName) {
          parts.push(`天盘${ruMu.stem}临${palaceName}（入墓象，先稳住再小范围试探）`)
        }
      }
    }
    return parts.length > 0 ? `盘面程序线索：${parts.join('；')}。` : ''
  }

  if (method === 'zhougong') {
    const parts: string[] = []
    const keywords = readDreamKeywords(divinationData.keywords)
    if (keywords.length > 0) {
      parts.push(`核心意象${keywords.slice(0, 2).join('、')}`)
    }
    const firstCategory = readFirstDreamCategoryName(divinationData.categories)
    if (firstCategory) {
      parts.push(`梦境主题${firstCategory}`)
    }
    const fortuneTone = dreamFortuneToneLabel(divinationData.fortune)
    // 情绪底色只作附属线索，单独不足以构成追问程序摘要
    if ((keywords.length > 0 || firstCategory) && fortuneTone) {
      parts.push(`情绪底色${fortuneTone}`)
    }
    if (category && (keywords.length > 0 || firstCategory)) {
      parts.push(`议题回扣：${dreamCategoryGloss(category)}`)
    }
    return parts.length > 0
      ? `盘面程序线索：${parts.join('；')}（象征提醒，非预言；禁止恐吓式断语）。`
      : ''
  }

  if (method === 'palmistry') {
    const parts: string[] = []
    const lineSummary = readPalmistryLineText(divinationData.lineSummary)
    const lifeLine = readPalmistryLineText(divinationData.lifeLine)
    const headLine = readPalmistryLineText(divinationData.headLine)
    const heartLine = readPalmistryLineText(divinationData.heartLine)
    if (lineSummary) parts.push(`掌纹整体${lineSummary.slice(0, 18)}`)
    if (lifeLine) parts.push(`生命线${lifeLine.slice(0, 18)}`)
    if (headLine) parts.push(`智慧线${headLine.slice(0, 18)}`)
    if (heartLine) parts.push(`感情线${heartLine.slice(0, 18)}`)
    // 议题回扣只作附属线索；无实质主线时不单独冒充盘面程序摘要
    if (category && (lineSummary || lifeLine || headLine || heartLine)) {
      parts.push(`议题回扣：${palmistryCategoryGloss(category)}`)
    }
    return parts.length > 0
      ? `盘面程序线索：${parts.join('；')}（主线启发式，非医疗诊断）。`
      : ''
  }

  return ''
}

export const addFollowUp = (threadId: string, question: string): ConsultationThread | null => {
  const thread = getConsultationThread(threadId)
  const substantialQuestion = readSubstantialChartString(question)

  if (!thread || !thread.isUnlocked || thread.followUpsRemaining <= 0 || !substantialQuestion) {
    return null
  }

  // 档案已可起盘但同法对账尚未完成：拒收追问，避免按旧 skipped 盘落盘并扣次数
  if (needsBaziBirthReconcile(thread)) {
    return null
  }

  const now = Date.now()

  // 落盘前重读本机：换法/对账可能已完成，避免用旧 method/盘面覆盖新状态
  const freshest = getConsultationThread(threadId)
  if (
    !freshest ||
    !freshest.isUnlocked ||
    freshest.followUpsRemaining <= 0 ||
    needsBaziBirthReconcile(freshest) ||
    freshest.recommendation.method !== thread.recommendation.method
  ) {
    return null
  }

  const programClue = buildFollowUpProgramClue(
    freshest.divinationData,
    freshest.recommendation.method,
    freshest.intake.category,
  )
  const knowledgeHint = buildFollowUpKnowledgeHint(
    freshest.recommendation.method,
    freshest.divinationData,
    freshest.intake.category,
  )
  const styleHint = preferredStylePromptHint(freshest.intake.preferredStyle)
  const readingBoundaryHint = readingBoundaryPromptHint(freshest.recommendation.method)
  const immediateTip = categoryImmediate(freshest.intake.category)[0]
  const avoidTip = categoryAvoid(freshest.intake.category)[0]
  const assistantReply =
    sanitizeDisplayProse(
      `从${freshest.recommendation.label}的专业视角看，你追问的“${substantialQuestion}”需要先回到原问题的核心信号。${programClue}${knowledgeHint ? `${knowledgeHint}。` : ''}${styleHint}${readingBoundaryHint ? ` ${readingBoundaryHint}` : ''} 建议：${immediateTip}；同时${avoidTip}。`,
    ) || '先回到原问题的核心信号，再选一个最小可观察动作。'

  const updatedThread: ConsultationThread = {
    ...freshest,
    followUpsRemaining: freshest.followUpsRemaining - 1,
    updatedAt: Math.max(now, freshest.updatedAt),
    messages: [
      ...freshest.messages,
      {
        id: createId('msg_'),
        role: 'user',
        content: substantialQuestion,
        createdAt: now,
      },
      {
        id: createId('msg_'),
        role: 'assistant',
        content: assistantReply,
        createdAt: now,
      },
    ],
  }

  const saved = saveConsultationThread(updatedThread)
  if (saved) {
    if (shouldSyncConsultationThread(updatedThread)) {
      void syncUnlockedConsultationRecord(updatedThread)
    }
    try {
      const programHint = resolveConsultationMemoryProgramHint(updatedThread)
      appendMemoryEvent({
        id: `mem_fu_${updatedThread.id}_${now}`,
        threadId: updatedThread.id,
        category: updatedThread.intake.category,
        method: updatedThread.recommendation.method,
        title: `追问：${sanitizeDisplayProse(substantialQuestion.slice(0, 20)) || '继续确认'}`,
        createdAt: now,
        ...(programHint ? { programHint } : {}),
      })
    } catch (error) {
      console.warn('写入追问记忆时间线失败:', error)
    }
  }
  return saved ? updatedThread : null
}
