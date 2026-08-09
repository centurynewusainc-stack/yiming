import type { ConsultationCategory } from './types'

/** 六爻用神六亲 → 议题白话锚点（有 category 时消歧） */
export const getUseGodRelationGloss = (relation: string, category?: ConsultationCategory): string => {
  if (relation === '父母') {
    if (category === 'dream') return '多对应潜意识提醒背后的责任或未尽事项'
    if (category === 'family') return '多对应家庭责任与相处承托'
    return '多对应家庭、责任或学业承托'
  }
  if (relation === '妻财') {
    if (category === 'relationship') return '多对应感情互动与关系边界'
    if (category === 'wealth') return '多对应财运资源与收益边界'
    return '多对应财运资源或感情互动'
  }
  if (relation === '官鬼') {
    if (category === 'career') return '多对应事业岗位与规则压力'
    if (category === 'fortune') return '多对应综合节奏与外部压力'
    return '多对应事业岗位或综合节奏压力'
  }
  if (relation === '世爻') return '卦中未见对应六亲时暂以世爻作参照'
  return '对应当前问题最相关的一处力量'
}

/** 奇门用神门象 → 议题白话锚点（有 category 时消歧） */
export const usefulDoorGloss = (door: string | undefined, category?: ConsultationCategory): string => {
  if (door === '开门') {
    if (category === 'career') return '多对应事业推进入口'
    if (category === 'fortune') return '多对应综合开局入口'
    return '多对应事业推进或综合开局入口'
  }
  if (door === '生门') {
    if (category === 'wealth') return '多对应财运机会或资源生发入口'
    return '多对应财运机会或资源生发入口'
  }
  if (door === '休门') {
    if (category === 'relationship') return '多对应关系缓和与相处节奏入口'
    if (category === 'family') return '多对应家庭沟通或关系缓和入口'
    return '多对应家庭沟通或关系缓和入口'
  }
  return '对应当前问题最相关的门象入口'
}

/** 八字十神功能角色 → 议题白话锚点（有 category 时消歧） */
export const tenGodRoleGloss = (tenGod: string, category?: ConsultationCategory): string => {
  if (tenGod.includes('财')) {
    if (category === 'relationship') return '多对应感情互动与付出边界'
    if (category === 'wealth') return '多对应财运资源与收益边界'
    return '多对应财运资源或感情互动边界'
  }
  if (tenGod.includes('官') || tenGod.includes('杀')) {
    if (category === 'career') return '多对应事业岗位与规则压力'
    if (category === 'fortune') return '多对应综合节奏与外部压力'
    return '多对应事业岗位、规则或综合节奏压力'
  }
  if (tenGod.includes('印')) {
    if (category === 'family') return '多对应家庭承托与支持系统'
    return '多对应家庭承托、学习依靠或支持系统'
  }
  if (tenGod.includes('食') || tenGod.includes('伤')) return '多对应输出表达、创意发挥与对外交付'
  if (tenGod.includes('比') || tenGod.includes('劫')) return '多对应同类协作、竞争或资源分摊'
  return '现阶段最值得先盯的功能角色'
}

/** 解梦议题 → 白话锚点 */
export const dreamCategoryGloss = (category?: ConsultationCategory): string => {
  if (category === 'relationship') return '多回扣感情互动边界与沟通节奏'
  if (category === 'career') return '多回扣事业学业压力与节奏取舍'
  if (category === 'wealth') return '多回扣资源得失与风险边界'
  if (category === 'family') return '多回扣家庭责任与相处边界'
  if (category === 'fortune') return '多回扣阶段节奏指标与是否加减码'
  if (category === 'dream') return '多回扣梦境象征与醒后可执行动作'
  return '多回扣当下整体节奏与优先观察点'
}

/** 手相议题 → 白话锚点 */
export const palmistryCategoryGloss = (category?: ConsultationCategory): string => {
  if (category === 'relationship') return '优先看感情线边界，再看互动是否过度消耗'
  if (category === 'career') return '优先看智慧线专注与判断是否被打断'
  if (category === 'wealth') return '优先看生命线恢复力，再谈资源加压是否过早'
  if (category === 'family') return '优先看承压与情绪边界，是否被家庭责任拖垮节奏'
  if (category === 'fortune') return '优先看整体承压与恢复节奏，再决定是否加减码'
  return '先看整体承压与恢复节奏，再决定要不要加压'
}
