import topicsData from './generated/knowledge-topics.json'

export type KnowledgeReference = {
  topicId: string
  version: string
  title: string
  matchReason: string
}

type Topic = { topicId: string; version: string; title: string }
const topics = topicsData.topics as Topic[]

/** 内部保存稳定 ID/版本；UI 仅使用 title 与可读匹配原因。 */
export const buildKnowledgeReferences = (topicIds: string[], matchReason: string): KnowledgeReference[] =>
  [...new Set(topicIds)].flatMap((topicId) => {
    const topic = topics.find((item) => item.topicId === topicId)
    return topic ? [{ topicId, version: topic.version, title: topic.title, matchReason }] : []
  })
