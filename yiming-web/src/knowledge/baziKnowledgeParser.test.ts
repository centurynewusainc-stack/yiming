import { describe, expect, it } from 'vitest'

import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import { buildTopic } from './baziKnowledgeTestBuilders'

describe('parseBaziKnowledgeTopic', () => {
  const fullTopicMarkdown = buildTopic(
      ['title: Sample Topic', 'slug: sample-topic', 'domain: bazi', 'type: core-theme', 'status: active'],
      [
        { heading: 'What It Is', content: 'Topic intro' },
        { heading: 'Signals', content: '- Signal A' },
      ],
    )

  it('parses frontmatter metadata from a markdown topic', () => {
    const topic = parseBaziKnowledgeTopic(fullTopicMarkdown, {
      domain: 'bazi',
      slug: 'fallback-topic',
    })

    expect(topic.declaredFrontmatter).toMatchObject({
      title: 'Sample Topic',
      slug: 'sample-topic',
      domain: 'bazi',
      type: 'core-theme',
      status: 'active',
    })
    expect(topic.normalizedFrontmatter).toMatchObject({
      title: 'Sample Topic',
      slug: 'sample-topic',
      domain: 'bazi',
      type: 'core-theme',
      status: 'active',
    })
  })

  it('parses structured sections from a markdown topic body', () => {
    const topic = parseBaziKnowledgeTopic(fullTopicMarkdown, {
      domain: 'bazi',
      slug: 'fallback-topic',
    })

    expect(topic.sections.map((section) => section.heading)).toEqual(['What It Is', 'Signals'])
    expect(topic.sections[0]?.content).toContain('Topic intro')
  })

  it('parses markdown content without frontmatter using fallback metadata', () => {
    const topic = parseBaziKnowledgeTopic(`# What It Is\n\nFallback body content\n\n# Signals\n\n- Signal A`, {
      domain: 'bazi',
      slug: 'day-master-strength',
    })

    expect(topic.declaredFrontmatter).toBeNull()
    expect(topic.normalizedFrontmatter).toMatchObject({
      slug: 'day-master-strength',
      domain: 'bazi',
      title: '',
      type: '',
      status: '',
    })
    expect(topic.body).toContain('Fallback body content')
    expect(topic.sections.map((section) => section.heading)).toEqual(['What It Is', 'Signals'])
  })

  it('keeps partial frontmatter lightweight by filling missing fields from defaults', () => {
    const topic = parseBaziKnowledgeTopic(buildTopic(
      ['title: Partial Topic'],
      [{ heading: 'What It Is', content: 'Partial body' }],
    ), {
      domain: 'bazi',
      slug: 'partial-topic',
    })

    expect(topic.declaredFrontmatter).toMatchObject({
      title: 'Partial Topic',
    })
    expect(topic.normalizedFrontmatter).toMatchObject({
      title: 'Partial Topic',
      slug: 'partial-topic',
      domain: 'bazi',
      type: '',
      status: '',
    })
  })
})
