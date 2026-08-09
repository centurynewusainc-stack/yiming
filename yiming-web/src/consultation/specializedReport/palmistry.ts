import { categoryLabel } from '../reportTemplate'
import { palmistryCategoryGloss } from '../categoryGloss'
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
import type { PalmistrySource, SpecializedReportModel } from './types'

const getPalmistrySource = (value: unknown): PalmistrySource | null => {
  if (!isRecord(value)) return null

  const { lineSummary, lifeLine, headLine, heartLine, notes } = value

  if (
    !isNonEmptyString(lineSummary) ||
    !isNonEmptyString(lifeLine) ||
    !isNonEmptyString(headLine) ||
    !isNonEmptyString(heartLine)
  ) {
    return null
  }

  if (!Array.isArray(notes) || notes.length === 0 || !notes.every(isNonEmptyString)) {
    return null
  }

  return {
    lineSummary: lineSummary.trim(),
    lifeLine: lifeLine.trim(),
    headLine: headLine.trim(),
    heartLine: heartLine.trim(),
    notes: notes.map((item) => item.trim()),
  }
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

export const buildPalmistrySpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake'>>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('palmistry', report)
  const source = getPalmistrySource(thread.divinationData)

  if (!source) return base

  const topic = thread.intake?.category
  const reminderDirection = source.notes[0] ?? getPrimaryAction(report, 0, topic)
  const topicLabel = topic ? categoryLabel(topic) : '当前'
  const topicGloss = palmistryCategoryGloss(topic)

  return {
    ...base,
    translation: {
      title: '白话解释',
      text: [
        `主线看生命线「${source.lifeLine}」、智慧线「${source.headLine}」、感情线「${source.heartLine}」。`,
        '白话是：先看承压与恢复节奏，再看判断是否被打断、情绪是否越界。',
        `结合${topicLabel}议题，${topicGloss}。`,
        `${reminderDirection}。这是节奏与边界提醒，不是医疗诊断或命定宣判。`,
      ].join(''),
    },
    resultCard: createResultCard('手相分析重点', [
      { label: '掌纹整体状态', value: source.lineSummary },
      { label: '生命线特征', value: source.lifeLine },
      { label: '智慧线特征', value: source.headLine },
      { label: '感情线特征', value: source.heartLine },
      { label: '当前提醒方向', value: reminderDirection },
    ]),
    whyThisMatters: createWhyThisMatters(
      '为什么这样看',
      '手相分析更看重主线状态、干扰纹变化和近期消耗会不会持续放大。',
      [
        `生命线特征“${source.lifeLine}”对应的是当前整体承压、恢复力和节奏感是否稳定。`,
        `智慧线特征“${source.headLine}”说明近期判断、专注和处理复杂事务时是否容易被打断。`,
        `感情线特征“${source.heartLine}”提示情绪波动会不会继续影响你现实里的决定和互动。`,
      ],
    ),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ?? source.lifeLine,
        '生命线更多是在提醒你先看体力、恢复力和日常节奏有没有被最近的消耗继续拉低。',
        getPrimaryAction(report, 0, topic),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ?? source.headLine,
        '智慧线的干扰更像是在提醒你先减掉分心项，再处理最需要判断力的那件事。',
        getPrimaryAction(report, 1, topic),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[2] ?? source.heartLine,
        '感情线起伏说明情绪感受已经开始影响行动节奏，先收边界比继续硬撑更重要。',
        getPrimaryAction(report, 2, topic),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '手相更适合看状态是否逐步稳定，不适合把掌纹解读成短期内立刻兑现的结果。',
      getCategoryTimingReasons(topic) ?? [
        '7天先看最近的干扰和消耗会不会继续放大，确认是不是短期波动。',
        '30天适合复盘节奏是否收稳，看看判断力和情绪起伏有没有明显改善。',
        '90天可以观察这类状态是逐步恢复，还是已经形成需要长期调整的趋势。',
      ],
      [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
