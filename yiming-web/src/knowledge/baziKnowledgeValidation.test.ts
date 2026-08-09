import { describe, expect, it } from 'vitest'

import { validateKnowledgeTopics } from './baziKnowledge'
import { createBaziKnowledgeValidator } from './baziKnowledgeValidator'
import type { KnowledgeValidationIssue } from './baziKnowledgeTypes'
import { buildStandardKnowledgeSections, buildTopic } from './baziKnowledgeTestBuilders'

const createValidator = (fixtures: Record<string, string>) =>
  createBaziKnowledgeValidator({
    listTopicFiles: () => Object.keys(fixtures),
    readTopicFile: (topicFile) => fixtures[topicFile],
  })

const summarizeIssue = (issue: KnowledgeValidationIssue) => {
  switch (issue.code) {
    case 'missing-frontmatter-field':
      return `${issue.topicFile}:${issue.code}:${issue.field}`
    case 'missing-fixed-sections':
      return `${issue.topicFile}:${issue.code}:${issue.missingHeadings.join('|')}`
    case 'duplicate-topic-id':
      return `${issue.topicFile}:${issue.code}:${issue.id}`
    case 'invalid-domain':
    case 'invalid-method':
      return `${issue.topicFile}:${issue.code}:${issue.actual}`
    case 'invalid-section-order':
      return `${issue.topicFile}:${issue.code}:${issue.actualHeadings.join('|')}`
    default: {
      const exhaustiveCheck: never = issue
      return exhaustiveCheck
    }
  }
}

describe('bazi knowledge validation', () => {
  it('validates the current bazi theme set through the public API', () => {
    const result = validateKnowledgeTopics('bazi')

    expect(result.domain).toBe('bazi')
    expect(result.valid).toBe(true)
    expect(result.topicCount).toBeGreaterThan(0)
    expect(result.issues).toEqual([])
    expect(result.inputError).toBeUndefined()
  })

  it('reports missing fields, invalid domain, and missing fixed sections', () => {
    const validator = createValidator({
      'alpha-topic.md': buildTopic(
        ['title: Alpha Topic', 'slug: shared-topic', 'domain: other', 'status: active'],
        [
          { heading: 'What It Is', content: 'Alpha intro' },
          { heading: 'Signals', content: '- Alpha signal' },
        ],
      ),
      'beta-topic.md': buildTopic(
        ['title: Beta Topic', 'slug: beta-topic', 'domain: bazi', 'type: core-theme', 'status: active'],
        [
          { heading: 'What It Is', content: 'Beta intro' },
          { heading: 'Why It Matters', content: 'Why beta matters' },
        ],
      ),
    })

    const result = validator.validateKnowledgeTopics()

    expect(result.valid).toBe(false)
    expect(result.topicCount).toBe(2)
    expect(result.issues.map(summarizeIssue)).toEqual([
      'alpha-topic.md:missing-frontmatter-field:type',
      'alpha-topic.md:invalid-domain:other',
      'alpha-topic.md:missing-fixed-sections:Why It Matters|Interpretation Rules|Common Misreadings|Output Guidance',
      'beta-topic.md:missing-fixed-sections:Signals|Interpretation Rules|Common Misreadings|Output Guidance',
    ])
  })

  it('reports duplicate ids separately from other validation failures', () => {
    const validator = createValidator({
        'alpha-topic.md': buildTopic(
          ['title: Alpha Topic', 'slug: shared-topic', 'domain: bazi', 'type: core-theme', 'status: active'],
          buildStandardKnowledgeSections('Alpha'),
        ),
        'beta-topic.md': buildTopic(
          ['title: Beta Topic', 'slug: shared-topic', 'domain: bazi', 'type: core-theme', 'status: active'],
          buildStandardKnowledgeSections('Beta'),
        ),
    })

    const result = validator.validateKnowledgeTopics()

    expect(result.valid).toBe(false)
    expect(result.issues.map(summarizeIssue)).toEqual(['beta-topic.md:duplicate-topic-id:bazi.shared-topic'])
  })

  it('reports invalid section order separately from missing section failures', () => {
    const validator = createValidator({
      'gamma-topic.md':
        buildTopic(
          ['title: Gamma Topic', 'slug: gamma-topic', 'domain: bazi', 'type: core-theme', 'status: active'],
          [
            { heading: 'What It Is', content: 'Gamma intro' },
            { heading: 'Signals', content: '- Gamma signal' },
            { heading: 'Why It Matters', content: 'Gamma importance' },
            { heading: 'Interpretation Rules', content: 'Rule text' },
            { heading: 'Common Misreadings', content: 'Misreading text' },
            { heading: 'Output Guidance', content: 'Output text' },
          ],
        ),
    })

    const result = validator.validateKnowledgeTopics()

    expect(result.valid).toBe(false)
    expect(result.issues).toEqual([
      {
        code: 'invalid-section-order',
        topicFile: 'gamma-topic.md',
        expectedHeadings: ['What It Is', 'Why It Matters', 'Signals', 'Interpretation Rules', 'Common Misreadings', 'Output Guidance'],
        actualHeadings: ['What It Is', 'Signals', 'Why It Matters', 'Interpretation Rules', 'Common Misreadings', 'Output Guidance'],
      },
    ])
  })

  it('reports an invalid method when a topic declares a non-bazi method', () => {
    const validator = createValidator({
      'delta-topic.md': buildTopic(
        ['title: Delta Topic', 'slug: delta-topic', 'domain: bazi', 'method: qimen', 'type: core-theme', 'status: active'],
        buildStandardKnowledgeSections('Delta'),
      ),
    })

    const result = validator.validateKnowledgeTopics()

    expect(result.valid).toBe(false)
    expect(result.issues.map(summarizeIssue)).toEqual(['delta-topic.md:invalid-method:qimen'])
  })

  it('returns a concrete issue when the public validate API receives an unsupported method', () => {
    const result = validateKnowledgeTopics('other' as never)

    expect(result).toEqual({
      domain: 'bazi',
      valid: false,
      topicCount: 0,
      issues: [],
      inputError: {
        input: 'method',
        expected: 'bazi',
        actual: 'other',
      },
    })
  })
})
