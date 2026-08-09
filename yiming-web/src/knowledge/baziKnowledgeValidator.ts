import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import { BAZI_KNOWLEDGE_FIXED_SECTION_ORDER } from './baziKnowledgeSchema'
import type {
  BaziKnowledgeSource,
  KnowledgeFrontmatter,
  KnowledgeValidationIssue,
  KnowledgeValidationResult,
} from './baziKnowledgeTypes'

const REQUIRED_FRONTMATTER_FIELDS: Array<keyof KnowledgeFrontmatter> = ['title', 'slug', 'domain', 'type', 'status']

const buildTopicId = (domain: string, slug: string) => `${domain}.${slug}`

export const createBaziKnowledgeValidator = (source: BaziKnowledgeSource) => ({
  validateKnowledgeTopics(): KnowledgeValidationResult {
    const issues: KnowledgeValidationIssue[] = []
    const seenIds = new Set<string>()
    const topicFiles = source.listTopicFiles()

    for (const topicFile of topicFiles) {
      const slug = topicFile.replace(/\.md$/, '')
      const content = source.readTopicFile(topicFile)
      const parsedTopic = parseBaziKnowledgeTopic(content, { domain: 'bazi', slug })
      const { declaredFrontmatter, normalizedFrontmatter, sections } = parsedTopic

      for (const field of REQUIRED_FRONTMATTER_FIELDS) {
        if (!declaredFrontmatter || !declaredFrontmatter[field]) {
          issues.push({
            code: 'missing-frontmatter-field',
            topicFile,
            field,
          })
        }
      }

      if (declaredFrontmatter?.domain !== undefined && declaredFrontmatter.domain !== 'bazi') {
        issues.push({
          code: 'invalid-domain',
          topicFile,
          expected: 'bazi',
          actual: String(declaredFrontmatter.domain),
        })
      }

      if (declaredFrontmatter?.method !== undefined && declaredFrontmatter.method !== 'bazi') {
        issues.push({
          code: 'invalid-method',
          topicFile,
          expected: 'bazi',
          actual: String(declaredFrontmatter.method),
        })
      }

      const topicId = buildTopicId('bazi', normalizedFrontmatter.slug)

      if (seenIds.has(topicId)) {
        issues.push({
          code: 'duplicate-topic-id',
          topicFile,
          id: topicId,
        })
      } else {
        seenIds.add(topicId)
      }

      const actualHeadings = sections.map((section) => section.heading)
      const sectionHeadingSet = new Set(actualHeadings)
      const missingHeadings = BAZI_KNOWLEDGE_FIXED_SECTION_ORDER.filter((heading) => !sectionHeadingSet.has(heading))

      if (missingHeadings.length > 0) {
        issues.push({
          code: 'missing-fixed-sections',
          topicFile,
          missingHeadings,
        })
      } else if (actualHeadings.join('||') !== BAZI_KNOWLEDGE_FIXED_SECTION_ORDER.join('||')) {
        issues.push({
          code: 'invalid-section-order',
          topicFile,
          expectedHeadings: [...BAZI_KNOWLEDGE_FIXED_SECTION_ORDER],
          actualHeadings,
        })
      }
    }

    return {
      domain: 'bazi',
      valid: issues.length === 0,
      topicCount: topicFiles.length,
      issues,
    }
  },
})
