/** 追问知识提示追加 Common Misreadings 短句（与报告 prompt「避免误判」同源口径） */
export const formatFollowUpMisreadingSuffix = (misreadingsRaw: string): string => {
  const compact = misreadingsRaw.replace(/\s+/g, ' ').trim()
  if (!compact) return ''
  const short = compact.slice(0, 80)
  return `；避免误判：${short}${compact.length > 80 ? '…' : ''}`
}

/** 用户可见追问知识提示：用主题中文标题，不暴露 slug */
export const formatFollowUpKnowledgeHintBody = (
  title: string,
  source: string,
  misreadingSuffix = '',
): string => {
  const short = source.slice(0, 120)
  return `知识提示（${title}）：${short}${source.length > 120 ? '…' : ''}${misreadingSuffix}`
}
