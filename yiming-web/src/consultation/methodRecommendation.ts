import type { ConsultationPreferences } from '../core/consultationPreferences'
import { hasSubstantialChartText, readSubstantialChartString } from '../games/shared/chartString'
import { hasBaziChartInputs } from './baziChartInputs'
import { posterHookForCategory } from './categoryActionPlan'
import { categoryLabel } from './reportTemplate'
import type { ConsultationCategory, ConsultationIntake, ConsultationMethod, MethodRecommendation } from './types'

const METHOD_LABELS: Record<ConsultationMethod, string> = {
  liuyao: '六爻占问',
  qimen: '奇门决策',
  bazi: '八字命盘',
  zhougong: '周公解梦',
  palmistry: '手相分析',
}

const LONG_TERM_KEYWORDS = ['长期', '人生', '适合', '性格', '命盘', '未来几年']
const CAREER_DECISION_KEYWORDS = ['跳槽', '合作', '创业', '选择', '决策', '项目', '时机']
const WEALTH_DECISION_KEYWORDS = [...CAREER_DECISION_KEYWORDS, '合伙', '生意']
const LONG_TERM_BAZI_CATEGORIES = new Set<ConsultationCategory>([
  'relationship',
  'career',
  'wealth',
  'family',
  'fortune',
])
const HABIT_METHODS = new Set<ConsultationMethod>(['liuyao', 'qimen', 'bazi'])

const hasAnyKeyword = (text: string, keywords: string[]) => keywords.some((keyword) => text.includes(keyword))

const alternative = (method: ConsultationMethod, reason: string): MethodRecommendation['alternatives'][number] => ({
  method,
  label: METHOD_LABELS[method],
  reason,
})

const buildRecommendation = (
  method: ConsultationMethod,
  reason: string,
  alternatives: MethodRecommendation['alternatives'],
): MethodRecommendation => ({
  method,
  label: METHOD_LABELS[method],
  reason,
  alternatives,
})

const withHabitBias = (
  base: MethodRecommendation,
  prefs: Pick<ConsultationPreferences, 'lastMethod'> | null | undefined,
  intake: ConsultationIntake,
): MethodRecommendation => {
  const lastMethod = prefs?.lastMethod
  if (!lastMethod || !HABIT_METHODS.has(lastMethod) || lastMethod === base.method) {
    return base
  }

  // 仅在默认六爻兜底时延续匿名偏好；强规则（梦境/八字长期/事业决策/关系关键词）不覆盖
  if (base.method !== 'liuyao' || !base.reason.includes('默认使用六爻')) {
    return base
  }

  // 习惯是八字但本机档案不足以起盘时，不要延续到必跳过排盘的方法
  if (lastMethod === 'bazi' && !hasBaziChartInputs(intake)) {
    return base
  }

  const demoted = alternative(base.method, `若不想延续上次方法，仍可用${base.label}处理具体问题。`)
  const keptAlternatives = base.alternatives.filter((item) => item.method !== lastMethod)

  return buildRecommendation(
    lastMethod,
    `延续你上次习惯的${METHOD_LABELS[lastMethod]}，先沿熟悉框架看问题，再按需要切换。`,
    [demoted, ...keptAlternatives].slice(0, 2),
  )
}

const withCategoryActionTip = (reason: string, category: ConsultationCategory): string => {
  const tip = posterHookForCategory(category)
  return tip ? `${reason}行动上优先：${tip}。` : reason
}

export const recommendMethod = (
  intake: ConsultationIntake,
  prefs?: Pick<ConsultationPreferences, 'lastMethod'> | null,
): MethodRecommendation => {
  const questionContext = [
    readSubstantialChartString(intake.question) ?? '',
    readSubstantialChartString(intake.background) ?? '',
    ...intake.focusAreas
      .map((item) => readSubstantialChartString(item))
      .filter((item): item is string => Boolean(item)),
  ]
    .filter((item) => hasSubstantialChartText(item))
    .join(' ')

  if (intake.category === 'dream') {
    return buildRecommendation(
      'zhougong',
      withCategoryActionTip(
        `${categoryLabel('dream')}适合以周公解梦抓核心意象与醒后情绪底色，当作象征提醒而非预言。`,
        'dream',
      ),
      [alternative('liuyao', '如果想进一步问具体事情走向，可用六爻占问聚焦现实结果。')],
    )
  }

  if (
    hasBaziChartInputs(intake) &&
    LONG_TERM_BAZI_CATEGORIES.has(intake.category) &&
    hasAnyKeyword(questionContext, LONG_TERM_KEYWORDS) &&
    // 事业/运势/财富的具体决策关键词（含「适合跳槽」）优先奇门，
    // 其余带完整出生资料的长期关系、财富与家庭问题回到本命八字。
    !(
      (intake.category === 'career' || intake.category === 'fortune') &&
      hasAnyKeyword(questionContext, CAREER_DECISION_KEYWORDS)
    ) &&
    !(
      intake.category === 'wealth' &&
      hasAnyKeyword(questionContext, WEALTH_DECISION_KEYWORDS)
    )
  ) {
    return buildRecommendation('bazi', '已提供出生信息，适合用八字命盘分析长期趋势与个人特质。', [
      alternative('liuyao', '若更关心短期结果或眼前这件事，可补充六爻占问。'),
    ])
  }

  if (intake.category === 'career' && hasAnyKeyword(questionContext, CAREER_DECISION_KEYWORDS)) {
    return buildRecommendation(
      'qimen',
      withCategoryActionTip(`${categoryLabel('career')}、项目决策与时机判断适合用奇门决策。`, 'career'),
      [
        alternative('liuyao', '如果想验证某个选项的短期结果，可用六爻占问。'),
        alternative('bazi', '如果想看职业底盘、长期适配度与发展节奏，可用八字命盘。'),
      ],
    )
  }

  if (intake.category === 'fortune' && hasAnyKeyword(questionContext, CAREER_DECISION_KEYWORDS)) {
    return buildRecommendation(
      'qimen',
      withCategoryActionTip(
        `${categoryLabel('fortune')}下的选择与行动窗口判断适合用奇门决策。`,
        'fortune',
      ),
      [
        alternative('liuyao', '如果想验证某个选项的短期结果，可用六爻占问。'),
        alternative('bazi', '如果想看阶段节奏与个人资源配置，可用八字命盘。'),
      ],
    )
  }

  if (intake.category === 'relationship') {
    return buildRecommendation(
      'liuyao',
      withCategoryActionTip(
        `${categoryLabel('relationship')}、对方态度与近期互动适合用六爻占问。`,
        'relationship',
      ),
      [
        alternative('qimen', '如果要判断关系中的时机、行动窗口或推进策略，可用奇门决策。'),
        alternative('bazi', '如果想看长期缘分、性格匹配与相处模式，可用八字命盘。'),
      ],
    )
  }

  if (intake.category === 'family') {
    return buildRecommendation(
      'liuyao',
      withCategoryActionTip(
        `${categoryLabel('family')}、责任边界与近期互动适合用六爻占问，用神优先看父母类力量。`,
        'family',
      ),
      [
        alternative('bazi', '如果想看家庭角色与长期相处模式，可用八字命盘。'),
        alternative('qimen', '如果要判断沟通时机或推进策略，可用奇门决策。'),
      ],
    )
  }

  if (intake.category === 'wealth' && hasAnyKeyword(questionContext, WEALTH_DECISION_KEYWORDS)) {
    return buildRecommendation(
      'qimen',
      withCategoryActionTip(
        `${categoryLabel('wealth')}、出手时机与合作窗口判断适合用奇门决策。`,
        'wealth',
      ),
      [
        alternative('liuyao', '如果想验证某个选项的短期结果，可用六爻占问。'),
        alternative('bazi', '如果想看长期财帛底盘与资源配置节奏，可用八字命盘。'),
      ],
    )
  }

  if (intake.category === 'wealth') {
    return buildRecommendation(
      'liuyao',
      withCategoryActionTip(
        `${categoryLabel('wealth')}与收益边界适合先用六爻占问看短期结果与阻力。`,
        'wealth',
      ),
      [
        alternative('qimen', '如果更关心出手时机、合作窗口或行动顺序，可用奇门决策。'),
        alternative('bazi', '如果想看长期财帛底盘与资源配置节奏，可用八字命盘。'),
      ],
    )
  }

  if (intake.category === 'fortune' && hasBaziChartInputs(intake)) {
    return buildRecommendation(
      'bazi',
      withCategoryActionTip(
        `${categoryLabel('fortune')}且已有出生信息，适合用八字命盘看阶段节奏与个人资源配置。`,
        'fortune',
      ),
      [
        alternative('liuyao', '如果更关心近几天具体事情的结果，可用六爻占问。'),
        alternative('qimen', '如果更关心行动窗口与推进顺序，可用奇门决策。'),
      ],
    )
  }

  return withHabitBias(
    buildRecommendation('liuyao', '默认使用六爻占问处理具体问题与近期趋势。', [
      alternative('qimen', '如果问题涉及选择、时机或行动策略，可用奇门决策。'),
      alternative('bazi', '如果问题更偏长期趋势、个人特质或人生方向，可用八字命盘。'),
    ]),
    prefs,
    intake,
  )
}
