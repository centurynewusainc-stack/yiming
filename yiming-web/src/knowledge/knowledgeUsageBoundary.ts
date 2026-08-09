export type KnowledgeUsageMode = 'consultation' | 'game'

/** 咨询报告：要求在 coreSignals 标记知识依据（中文主题名，勿写 slug） */
export const KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION =
  '使用边界：这些主题是解释框架，不是本次个案的事实结论。必须先以占验数据 JSON 为准，再选择相关主题解释；不能因为知识文本存在就臆造盘面信号。涉及知识主题时，请在 divinationBasis.coreSignals 中用“知识依据：<中文主题名>”标记所采用的主题（与上方主题标题一致，禁止写主题 ID/slug）。'

/** 游戏解盘：自由文本，无 coreSignals 结构 */
export const KNOWLEDGE_USAGE_BOUNDARY_GAME =
  '使用边界：这些主题是解释框架，不是本次个案的事实结论。必须先以本次盘面/问句为准，再选择相关主题解释；不能因为知识文本存在就臆造程序盘面字段。涉及知识主题时，请在解盘正文点明采用的中文主题名，禁止写主题 ID/slug，也不要假装写入 divinationBasis.coreSignals。'

/** @deprecated 请优先用 KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION */
export const KNOWLEDGE_USAGE_BOUNDARY = KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION

export const withKnowledgeUsageBoundary = (
  body: string,
  mode: KnowledgeUsageMode = 'consultation',
): string => {
  const text = body.trim()
  if (!text) return ''
  const boundary =
    mode === 'game' ? KNOWLEDGE_USAGE_BOUNDARY_GAME : KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION
  return `${text}\n\n${boundary}`
}
