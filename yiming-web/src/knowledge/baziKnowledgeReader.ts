import { parseBaziKnowledgeFrontmatter, parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import type { BaziKnowledgeSource, KnowledgeTopic, KnowledgeTopicSummary } from './baziKnowledgeTypes'

const getTopicSummary = (topicFile: string, source: BaziKnowledgeSource): KnowledgeTopicSummary => {
  const slug = topicFile.replace(/\.md$/, '')
  const frontmatter = parseBaziKnowledgeFrontmatter(source.readTopicFile(topicFile), { domain: 'bazi', slug })

  return {
    id: `${frontmatter.domain}.${frontmatter.slug}`,
    ...frontmatter,
  }
}

export const createBaziKnowledgeReader = (source: BaziKnowledgeSource) => ({
  listKnowledgeTopics(): KnowledgeTopicSummary[] {
    return source.listTopicFiles().map((topicFile) => getTopicSummary(topicFile, source))
  },

  getKnowledgeTopic(id: string): KnowledgeTopic | null {
    const [domain, slug] = id.split('.')

    if (domain !== 'bazi' || !slug) {
      return null
    }

    const topicFile = `${slug}.md`
    const availableFiles = source.listTopicFiles()

    if (!availableFiles.includes(topicFile)) {
      return null
    }

    const { normalizedFrontmatter, body, sections } = parseBaziKnowledgeTopic(source.readTopicFile(topicFile), { domain: 'bazi', slug })

    return {
      id: `${normalizedFrontmatter.domain}.${normalizedFrontmatter.slug}`,
      ...normalizedFrontmatter,
      content: body,
      sectionHeadings: sections.map((section) => section.heading),
      sections,
    }
  },
})
