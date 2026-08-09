import type { ConsultationCategory } from './types'

const TOPIC: Record<ConsultationCategory, string> = {
  relationship: '感情关系',
  career: '事业发展',
  wealth: '财富规划',
  family: '家庭事务',
  fortune: '综合运势',
  dream: '梦境解析',
}

/** 议题定制：机会 / 阻力 / 即时 / 短期 / 避免 / 追问 */

export const categoryOpportunity = (category: ConsultationCategory): string => {
  switch (category) {
    case 'relationship':
      return '适合用一次清晰、低压力的沟通或互动试探，验证真实态度后再决定是否加大投入。'
    case 'career':
      return '适合先做一个可撤回的小范围验证（打听、试用、对照条件），再决定是否正式推进。'
    case 'wealth':
      return '适合先用小仓位或纸上推演验证收益边界，再决定是否加大资源配置。'
    case 'family':
      return '适合先就一件具体事项对齐责任边界与沟通节奏，再谈更大调整。'
    case 'dream':
      return '适合把主意象落到一件醒后可执行的小事上，观察情绪是否回落。'
    case 'fortune':
      return '适合先稳住当前阶段节奏，用一到两个可观察指标验证再谈加减码。'
    default:
      return '适合用一次清晰沟通或小范围行动验证真实反馈，再决定是否加大投入。'
  }
}

export const categoryObstacle = (category: ConsultationCategory): string => {
  switch (category) {
    case 'relationship':
      return '主要阻力来自期待过高、沟通节奏过急，以及把短期冷热当成关系定论。'
    case 'career':
      return '主要阻力来自信息不对称、时机未齐，以及过早押上不可逆成本。'
    case 'wealth':
      return '主要阻力来自收益预期偏高、风险边界不清，以及把短期波动当成长期趋势。'
    case 'family':
      return '主要阻力来自责任分工模糊、情绪先于事实，以及一次谈太多议题。'
    case 'dream':
      return '主要阻力来自把象征当预言、忽略醒后状态，以及拖延可执行的现实动作。'
    case 'fortune':
      return '主要阻力来自节奏不稳、过早加减码，以及把短期波动当成阶段定论。'
    default:
      return '主要阻力来自信息不对称、期待过高，以及过早把短期现象视为长期结果。'
  }
}

export const categoryImmediate = (category: ConsultationCategory): string[] => {
  switch (category) {
    case 'relationship':
      return ['把最想确认的态度拆成一个可观察的小互动目标', '记录对方回应与自身情绪，避免凭单次冷热下定论']
    case 'career':
      return ['列出这次推进最关键的 1-2 个可验证条件', '先做可撤回的信息收集，再决定是否正式出手']
    case 'wealth':
      return ['先写清这笔收益的上限、止损与观察窗口', '用小步验证替代一次性重仓']
    case 'family':
      return ['只挑一件具体事项谈清责任与时间节点', '先对齐事实，再谈情绪与长期安排']
    case 'dream':
      return ['写下梦里最反复的一个意象，并对应到现实里一件未完成的事', '今晚先做一个减消耗的小动作']
    case 'fortune':
      return ['先写下本周 1-2 个可观察的节奏指标（精力、反馈、资源）', '只做可撤回的小调整，暂不大幅加减码']
    default:
      return ['把最想确认的问题拆成一到两个可验证的小目标', '记录对方回应、外部条件与自身情绪变化，避免凭单点信息判断']
  }
}

export const categoryShortTerm = (category: ConsultationCategory): string[] => {
  switch (category) {
    case 'relationship':
      return ['两到四周内复盘互动频率与情绪消耗，再判断要不要加码', '准备一个更低压力的相处备选节奏，避免单线硬推']
    case 'career':
      return ['两到四周内对照关键条件是否兑现，再决定是否正式切换', '准备一条可回退路径，降低一次押错的成本']
    case 'wealth':
      return ['按预设观察窗口复盘收益与回撤，再决定是否加仓', '准备止损后的转向方案，避免越亏越追']
    case 'family':
      return ['两到四周内复盘责任分工是否真正落地', '若沟通仍卡，改成更小议题分次推进']
    case 'dream':
      return ['观察同类梦是否减少、醒后情绪是否回落', '把梦提醒转成白天边界习惯，而不是继续空转焦虑']
    case 'fortune':
      return ['两到四周内复盘节奏指标是否稳住，再决定是否加减码', '准备一个更低波动的备选节奏，避免单线硬推']
    default:
      return ['在两到四周内复盘关键反馈，判断是否继续推进', '准备一个稳妥备选方案，降低单一路径失误带来的影响']
  }
}

export const categoryAvoid = (category: ConsultationCategory): string[] => {
  switch (category) {
    case 'relationship':
      return ['避免催促、赌气或一次性摊牌', '避免把单次冷热写成关系终局']
    case 'career':
      return ['避免在关键条件未齐时仓促辞职或签约', '避免忽略合同、汇报线与协作成本等现实细节']
    case 'wealth':
      return ['避免一次重仓或被短期波动绑架', '避免忽略手续费、流动性与最坏情形']
    case 'family':
      return ['避免一次谈太多议题把场面谈崩', '避免用情绪压过责任边界与事实安排']
    case 'dream':
      return ['避免把梦写成必然应验的预言', '避免用恐吓式吉凶替代可执行边界']
    case 'fortune':
      return ['避免在节奏未稳时大幅加减码', '避免把单周波动写成阶段终局']
    default:
      return ['避免催促、赌气或一次性摊牌', '避免忽略合同、金钱、边界与责任分工等现实细节']
  }
}

export const categoryFollowUps = (category: ConsultationCategory): string[] => {
  const topic = TOPIC[category]
  switch (category) {
    case 'relationship':
      return [
        `在${topic}里，最该先确认的是对方态度还是自身边界？`,
        '接下来哪个低压力互动更适合试探真实反馈？',
        '如果对方持续冷淡，备选相处节奏应该如何调整？',
      ]
    case 'career':
      return [
        `这件事在${topic}中最关键的卡点是时机、条件还是协作？`,
        '哪一个可撤回动作更适合先验证方向？',
        '如果主路径受阻，备选岗位或项目该如何排序？',
      ]
    case 'wealth':
      return [
        `在${topic}里，收益窗口与风险边界哪个更该先钉死？`,
        '小仓试探的观察窗口设多久更合适？',
        '如果反馈偏弱，止损与转向条件分别是什么？',
      ]
    case 'family':
      return [
        `在${topic}里，最该先对齐的是责任分工还是沟通节奏？`,
        '哪一件具体事项适合作为本周唯一议题？',
        '如果对方暂不配合，边界与备选安排怎么定？',
      ]
    case 'dream':
      return [
        '这个梦最反复的意象，对应现实里哪件未完成的事？',
        '醒后情绪底色偏紧时，哪个减消耗动作最该先做？',
        '若同类梦继续出现，该如何调整白天边界？',
      ]
    case 'fortune':
      return [
        `在${topic}里，最该先稳住的是精力节奏还是外部反馈？`,
        '哪一个可观察指标最适合作为本周加减码依据？',
        '如果节奏仍不稳，备选低波动安排该如何调整？',
      ]
    default:
      return [
        `这件事在${topic}中最关键的阻力是什么？`,
        '接下来哪个时间点更适合主动推进？',
        '如果当前方案不顺，备选路径应该如何选择？',
      ]
  }
}

/** 注入报告 prompt：按议题对齐短期与避免 */
export const buildCategoryActionHint = (category: ConsultationCategory): string => {
  const topic = TOPIC[category]
  const short = categoryShortTerm(category)[0]
  const avoid = categoryAvoid(category)[0]
  return `行动建议对齐议题「${topic}」：短期优先「${short}」；应避免「${avoid}」。actionPlan 须贴合该议题，勿写通用空话。`
}

/** 分享海报钩子：议题优先，方法兜底 */
export const posterHookForCategory = (category: ConsultationCategory): string | null => {
  switch (category) {
    case 'relationship':
      return '先低压力试探，再谈加码'
    case 'career':
      return '先验证条件，再正式出手'
    case 'wealth':
      return '先定止损与观察窗'
    case 'family':
      return '先谈清一件事'
    case 'dream':
      return '把梦当提醒，不当预言'
    case 'fortune':
      return '先稳住阶段节奏，再谈加减码'
    default:
      return null
  }
}

/** 议题定制风险提醒（仍保留通用合规句） */
export const categoryRiskWarnings = (category: ConsultationCategory): string[] => {
  const common = [
    '不要把本报告作为医疗、法律、投资等重大事项的唯一决策依据。',
    '若现实证据与判断相反，应优先尊重事实变化并及时调整计划。',
  ]
  switch (category) {
    case 'relationship':
      return [
        ...common,
        '避免在情绪最强时做不可逆承诺或一次性摊牌，先保留回旋空间。',
      ]
    case 'career':
      return [
        ...common,
        '避免在关键条件未齐时仓促辞职、签约或公开表态。',
      ]
    case 'wealth':
      return [
        ...common,
        '避免一次重仓；任何收益判断都须自行核对手续费、流动性与最坏情形。',
      ]
    case 'family':
      return [
        ...common,
        '避免一次谈太多议题；先对齐事实与责任边界，再谈情绪。',
      ]
    case 'dream':
      return [
        ...common,
        '避免把梦写成必然应验的预言；优先落实醒后可执行的小动作。',
      ]
    case 'fortune':
      return [
        ...common,
        '避免在节奏未稳时大幅加减码；先用可观察指标验证再调整。',
      ]
    default:
      return [
        ...common,
        '避免在情绪波动较强时做不可逆承诺，先保留回旋空间。',
      ]
  }
}

/** 议题定制时间窗文案（应期窗口会覆盖对应段） */
export const categoryTimeline = (
  category: ConsultationCategory,
): { sevenDays: string; thirtyDays: string; ninetyDays: string } => {
  switch (category) {
    case 'relationship':
      return {
        sevenDays: '未来七天适合一次低压力互动试探，并记录对方回应与自身情绪。',
        thirtyDays: '三十天内复盘互动频率与情绪消耗，再决定是否加码投入。',
        ninetyDays: '九十天内看关系节奏是否可持续；若仍反复消耗，应调整相处边界。',
      }
    case 'career':
      return {
        sevenDays: '未来七天适合收集关键条件与可撤回信息，不做不可逆切换。',
        thirtyDays: '三十天内对照关键条件是否兑现，再决定是否正式推进。',
        ninetyDays: '九十天内看主路径是否落地；若仍卡住，启动备选岗位或项目排序。',
      }
    case 'wealth':
      return {
        sevenDays: '未来七天先写清收益上限、止损与观察窗口，只用小步验证。',
        thirtyDays: '三十天内按观察窗口复盘收益与回撤，再决定是否加仓。',
        ninetyDays: '九十天内看策略是否可复现；若回撤失控，执行止损与转向。',
      }
    case 'family':
      return {
        sevenDays: '未来七天只挑一件具体事项谈清责任与时间节点。',
        thirtyDays: '三十天内复盘责任分工是否真正落地，必要时缩小议题再谈。',
        ninetyDays: '九十天内看相处节奏是否缓和；若仍卡，改成分次推进与边界安排。',
      }
    case 'dream':
      return {
        sevenDays: '未来七天把主意象落到一件醒后可执行的小事，并观察情绪底色。',
        thirtyDays: '三十天内观察同类梦是否减少、醒后情绪是否回落。',
        ninetyDays: '九十天内把梦提醒转成白天边界习惯；若仍空转焦虑，调整作息与压力源。',
      }
    case 'fortune':
      return {
        sevenDays: '未来七天先稳住作息与节奏，只做可撤回的小调整并记录 1-2 个指标。',
        thirtyDays: '三十天内复盘节奏指标是否稳住，再决定是否加减码。',
        ninetyDays: '九十天内看阶段节奏是否可持续；若仍大幅波动，改走低波动备选安排。',
      }
    default:
      return {
        sevenDays: '未来七天适合收集信息、稳定情绪，并完成一次低风险确认。',
        thirtyDays: '三十天内可观察趋势是否变得清晰，若反馈持续正向再逐步推进。',
        ninetyDays: '九十天内重点看结果是否能落地，若仍反复拖延，应考虑调整期待或方案。',
      }
  }
}

/** 议题定制当前局势描述 */
export const categoryCurrentState = (category: ConsultationCategory, topic: string): string => {
  switch (category) {
    case 'relationship':
      return `目前${topic}仍处在态度试探与边界确认阶段，已有线索足以做初步判断，但不宜仓促定论。`
    case 'career':
      return `目前${topic}仍处在条件核对与路径选择阶段，已有线索足以做初步判断，但不宜仓促切换。`
    case 'wealth':
      return `目前${topic}仍处在收益边界与风险核对阶段，已有线索足以做初步判断，但不宜一次重仓。`
    case 'family':
      return `目前${topic}仍处在责任对齐与沟通节奏整理阶段，已有线索足以做初步判断，但不宜一次摊开所有议题。`
    case 'dream':
      return `目前${topic}仍处在意象整理与醒后动作落地阶段，已有线索足以做初步判断，但不宜把梦写成预言。`
    case 'fortune':
      return `目前${topic}仍处在阶段节奏整理与指标观察阶段，已有线索足以做初步判断，但不宜仓促加减码。`
    default:
      return `目前${topic}议题仍处在信息整理与趋势观察阶段，已有线索足以做初步判断，但不宜仓促定论。`
  }
}

/** 议题定制隐性因素 */
export const categoryHiddenFactors = (category: ConsultationCategory): string[] => {
  switch (category) {
    case 'relationship':
      return ['对方真实态度或边界可能尚未完全显现', '短期冷热容易放大焦虑或过度解读']
    case 'career':
      return ['关键条件、汇报线或协作成本可能尚未齐备', '短期机会感容易掩盖切换成本']
    case 'wealth':
      return ['手续费、流动性或最坏情形可能尚未算清', '短期波动容易被当成长期趋势']
    case 'family':
      return ['责任分工与彼此期待可能尚未对齐', '情绪先于事实时容易一次谈崩']
    case 'dream':
      return ['醒后情绪底色与白天压力源可能尚未对应清楚', '把象征当预言会拖慢可执行动作']
    case 'fortune':
      return ['阶段节奏与可观察指标可能尚未钉死', '短期波动容易被当成加减码信号']
    default:
      return ['当事人的真实态度或资源条件可能尚未完全显现', '短期情绪容易放大风险或机会的感受']
  }
}

/** 追问知识：附带议题即时动作与避坑 */
export const buildCategoryFollowUpActionHint = (category: ConsultationCategory): string => {
  const immediate = categoryImmediate(category)[0]
  const avoid = categoryAvoid(category)[0]
  return `议题行动：${immediate}；${avoid}`
}
