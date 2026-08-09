import type { ConsultationCategory } from '../consultation/types'

/** 独立游戏页写入记忆时间线时，按问题文案推断议题（默认综合运势） */
export const inferGameConsultationCategory = (question: string): ConsultationCategory => {
  const q = question.trim()
  if (!q) return 'fortune'
  if (/梦|梦见|梦境/.test(q)) return 'dream'
  if (/感情|恋爱|复合|分手|对象|前任|相亲|婚姻/.test(q)) return 'relationship'
  // 财富先于事业：避免「投资项目」因「项目」误归事业
  if (/财|钱|投资|收益|仓位|理财|亏|合伙|生意/.test(q)) return 'wealth'
  if (/工作|事业|升职|跳槽|岗位|面试|同事|老板|项目|创业/.test(q)) return 'career'
  if (/家|父母|孩子|居住|房产|家人/.test(q)) return 'family'
  return 'fortune'
}
