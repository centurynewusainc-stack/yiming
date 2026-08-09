import { describe, expect, it } from 'vitest'

import { getKnowledgeTopic, listKnowledgeTopics } from './baziKnowledge'

describe('baziKnowledge facade', () => {
  it('returns an empty list for unsupported domains', () => {
    expect(listKnowledgeTopics('other' as never)).toEqual([])
  })

  it('lists real bazi topics through the public facade', () => {
    const topics = listKnowledgeTopics('bazi')

    expect(topics.length).toBeGreaterThan(0)
    expect(topics.every((topic) => topic.domain === 'bazi')).toBe(true)
    expect(topics.every((topic) => topic.id.startsWith('bazi.'))).toBe(true)
  })

  it('reads a real bazi topic through the public facade', () => {
    const topic = getKnowledgeTopic('bazi.day-master-strength')

    expect(topic).not.toBeNull()
    expect(topic?.id).toBe('bazi.day-master-strength')
    expect(topic?.sectionHeadings.length).toBeGreaterThan(0)
  })

  it('returns null for an unknown topic id through the public facade', () => {
    expect(getKnowledgeTopic('bazi.missing-topic')).toBeNull()
  })
})
