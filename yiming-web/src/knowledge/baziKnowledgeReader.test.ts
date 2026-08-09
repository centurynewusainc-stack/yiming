import { describe, expect, it } from 'vitest'
import { createBaziKnowledgeReader } from './baziKnowledgeReader'
import { fixtureContentByFile, fixtureFiles } from './baziKnowledgeFixture'

const expectTopic = <T>(value: T | null): T => {
  expect(value).not.toBeNull()
  return value as T
}

const createFixtureReader = () =>
  createBaziKnowledgeReader({
    listTopicFiles: () => [...fixtureFiles],
    readTopicFile: (topicFile) => fixtureContentByFile[topicFile as (typeof fixtureFiles)[number]],
  })

const expectedFixtureTopicSummaries = [
  {
    id: 'bazi.alpha-topic',
    slug: 'alpha-topic',
    title: 'Alpha Topic',
    domain: 'bazi',
    type: 'core-theme',
    status: 'active',
  },
  {
    id: 'bazi.beta-topic',
    slug: 'beta-topic',
    title: '',
    domain: 'bazi',
    type: '',
    status: '',
  },
]

describe('createBaziKnowledgeReader', () => {
  it('lists the available bazi knowledge topics with metadata', () => {
    const topics = createFixtureReader().listKnowledgeTopics()

    expect(topics).toEqual(expectedFixtureTopicSummaries)
  })

  it('reads a single knowledge topic from the injected source with structured sections', () => {
    const nonNullTopic = expectTopic(createFixtureReader().getKnowledgeTopic('bazi.alpha-topic'))

    expect(nonNullTopic).toMatchObject({
      id: 'bazi.alpha-topic',
      slug: 'alpha-topic',
      domain: 'bazi',
      title: 'Alpha Topic',
      type: 'core-theme',
      status: 'active',
    })
    expect(nonNullTopic.content).toContain('Alpha intro')
    expect(nonNullTopic.sectionHeadings).toEqual(['What It Is', 'Signals'])
    expect(nonNullTopic.sections[0]).toMatchObject({
      heading: 'What It Is',
    })
    expect(nonNullTopic.sections[0]?.content).toContain('Alpha intro')
  })

  it('returns null for an unknown knowledge topic id', () => {
    expect(createFixtureReader().getKnowledgeTopic('bazi.unknown-topic')).toBeNull()
  })

  it('keeps reader fallback behavior light when source content has no frontmatter', () => {
    const nonNullTopic = expectTopic(createFixtureReader().getKnowledgeTopic('bazi.beta-topic'))

    expect(nonNullTopic).toMatchObject({
      id: 'bazi.beta-topic',
      slug: 'beta-topic',
      domain: 'bazi',
      title: '',
      type: '',
      status: '',
    })
    expect(nonNullTopic.content).toContain('Beta intro')
    expect(nonNullTopic.sectionHeadings).toEqual(['What It Is'])
  })
})
