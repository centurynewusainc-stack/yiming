import { categoryLabel, dreamFortuneToneLabel } from '../reportTemplate'
import { dreamCategoryGloss } from '../categoryGloss'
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
import type { SpecializedReportModel, ZhougongSource } from './types'

const zhougongFortunes = ['great', 'good', 'neutral', 'bad', 'terrible'] as const

const normalizeDreamFocus = (symbolism: string): string => {
  if (symbolism.includes('天意') || symbolism.includes('神秘') || symbolism.includes('灵性')) {
    return '这类梦更多在提醒你有一层尚未被正视的内心压力或旧问题。'
  }

  if (symbolism.includes('旧事')) {
    return '旧的人和事仍在牵动你当前的判断与情绪。'
  }

  if (symbolism.includes('未完成')) {
    return '有件还没真正收尾的事，正在持续占用你的注意力。'
  }

  return symbolism
}

const getZhougongSource = (value: unknown): ZhougongSource | null => {
  if (!isRecord(value)) return null

  const { dreamDescription, keywords, symbolism, categories, fortune } = value

  const isCategory = (category: unknown): category is ZhougongSource['categories'][number] =>
    isRecord(category) &&
    isNonEmptyString(category.id) &&
    isNonEmptyString(category.name) &&
    isNonEmptyString(category.description) &&
    Array.isArray(category.keywords) &&
    category.keywords.length > 0 &&
    category.keywords.every(isNonEmptyString) &&
    isNonEmptyString(category.color)

  if (!isNonEmptyString(dreamDescription)) return null
  if (!Array.isArray(keywords) || keywords.length === 0 || !keywords.every(isNonEmptyString)) return null
  if (!Array.isArray(symbolism) || symbolism.length === 0 || !symbolism.every(isNonEmptyString)) return null
  if (!Array.isArray(categories) || categories.length === 0 || !categories.every(isCategory)) return null
  if (!isNonEmptyString(fortune) || !zhougongFortunes.includes(fortune as ZhougongSource['fortune'])) return null

  return {
    dreamDescription: dreamDescription.trim(),
    keywords: keywords.map((item) => item.trim()),
    symbolism: symbolism.map((item) => item.trim()),
    categories: categories.map((category) => ({
      ...category,
      id: category.id.trim(),
      name: category.name.trim(),
      description: category.description.trim(),
      keywords: category.keywords.map((item) => item.trim()),
      color: category.color.trim(),
    })),
    fortune: fortune as ZhougongSource['fortune'],
  }
}

const fortunePlainLanguage = (fortune: ZhougongSource['fortune']): string => {
  const map: Record<ZhougongSource['fortune'], string> = {
    great: '醒后残留偏轻松，可把梦当作鼓励线索，仍要落到现实动作。',
    good: '醒后状态尚稳，适合把主意象映射到一件可处理的小事。',
    neutral: '情绪没有极端拉扯，更适合冷静复盘主意象，而不是急着断吉凶。',
    bad: '醒后仍偏紧绷，优先减消耗、收边界，再决定要不要深挖。',
    terrible: '压力感偏高，先稳住睡眠与白天节奏，把梦当提醒而非恐吓。',
  }

  return map[fortune]
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

export const buildZhougongSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake'>>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('zhougong', report)
  const source = getZhougongSource(thread.divinationData)

  if (!source) return base

  const dreamTheme = source.categories[0]?.name ?? '梦境提醒'
  const fallbackKeyword = source.categories[0]?.name ?? '反复梦境'
  const keySymbolism = normalizeDreamFocus(source.symbolism[0] ?? '潜意识提醒')
  const reminderDirection = report.actionPlan.immediate[0] ?? '先处理现实里最拖着你的那件事。'
  const topic = thread.intake?.category
  const topicLabel = topic ? categoryLabel(topic) : '当前'
  const topicGloss = dreamCategoryGloss(topic)

  return {
    ...base,
    translation: {
      title: '白话解释',
      text: [
        `核心意象看${source.keywords.slice(0, 2).join('、') || fallbackKeyword}，白话是：潜意识在反复提醒同一类压力或未完成事项。`,
        `结合${topicLabel}议题，${topicGloss}。`,
        keySymbolism,
        fortunePlainLanguage(source.fortune),
        '这是象征提醒，不是必然应验的预言。',
      ].join(''),
    },
    resultCard: createResultCard('周公解梦重点', [
      { label: '梦境主题', value: dreamTheme },
      { label: '核心意象', value: source.keywords.slice(0, 3).join('、') || fallbackKeyword },
      { label: '情绪底色', value: dreamFortuneToneLabel(source.fortune) ?? '情绪中性' },
      { label: '传统解释重心', value: keySymbolism },
      { label: '当前提醒方向', value: reminderDirection },
    ]),
    whyThisMatters: createWhyThisMatters(
      '为什么这样看',
      '解梦更强调反复意象、醒后情绪和现实里还没处理完的牵挂，不只是单看吉凶。',
      [
        `梦里反复出现${source.keywords[0] ?? fallbackKeyword}，说明这类意象已经持续占用你的注意力。`,
        `${keySymbolism}说明当前最需要面对的，是内心还没真正消化完的旧问题或压力。`,
        '这类梦更适合作为现实提醒来理解，重点是把潜意识信号翻译成眼下能处理的事情。',
      ],
    ),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ?? source.keywords[0] ?? fallbackKeyword,
        '这个梦境信号反复出现，说明那件一直拖着没处理的事已经开始在睡梦里追着你跑。',
        getPrimaryAction(report, 0, topic),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ?? source.symbolism[0] ?? keySymbolism,
        '旧场景被反复带回梦里，通常不是巧合，而是在提醒你把不安落到现实中的一件具体事项上。',
        getPrimaryAction(report, 1, topic),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[2] ?? dreamTheme,
        '醒后情绪还没散，说明现在更适合先收边界、减消耗，再决定要不要继续硬扛。',
        getPrimaryAction(report, 2, topic),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '解梦更适合观察情绪和现实变化会不会持续回返，而不是把时间窗当成精准预测。',
      getCategoryTimingReasons(topic) ?? [
        '7天先看这类情绪或场景会不会继续反复出现，确认它是不是短期残留。',
        '30天适合复盘梦里的提醒，看看它是否已经明显影响到现实判断和行动节奏。',
        '90天是观察潜在压力有没有转成现实变化的重要节点，也适合重新评估要不要调整方向。',
      ],
      [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
