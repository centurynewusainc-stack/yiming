import { parse } from 'yaml'
import type {
  KnowledgeFrontmatter,
  KnowledgeTopicFallback,
  KnowledgeTopicSection,
  ParsedKnowledgeTopic,
} from './baziKnowledgeTypes'

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const SECTION_PATTERN = /^#\s+(.+)$/gm
const EMPTY_FRONTMATTER = {
  title: '',
  slug: '',
  type: '',
  status: '',
}

export const parseBaziKnowledgeRawFrontmatter = (content: string): Partial<KnowledgeFrontmatter> | null => {
  const frontmatterMatch = content.match(FRONTMATTER_PATTERN)

  return frontmatterMatch ? (parse(frontmatterMatch[1]) as Partial<KnowledgeFrontmatter> | null) : null
}

const normalizeFrontmatter = (frontmatter: Partial<KnowledgeFrontmatter> | null, fallback: KnowledgeTopicFallback): KnowledgeFrontmatter => ({
  title: typeof frontmatter?.title === 'string' ? frontmatter.title : '',
  slug: typeof frontmatter?.slug === 'string' && frontmatter.slug.length > 0 ? frontmatter.slug : fallback.slug,
  domain:
    frontmatter?.domain === 'bazi' ||
    frontmatter?.domain === 'liuyao' ||
    frontmatter?.domain === 'qimen' ||
    frontmatter?.domain === 'zhougong' ||
    frontmatter?.domain === 'palmistry'
      ? frontmatter.domain
      : fallback.domain,
  type: typeof frontmatter?.type === 'string' ? frontmatter.type : EMPTY_FRONTMATTER.type,
  status: typeof frontmatter?.status === 'string' ? frontmatter.status : EMPTY_FRONTMATTER.status,
})

export const parseBaziKnowledgeFrontmatter = (content: string, fallback: KnowledgeTopicFallback): KnowledgeFrontmatter => {
  const frontmatter = parseBaziKnowledgeRawFrontmatter(content)

  return normalizeFrontmatter(frontmatter, fallback)
}

export const parseBaziKnowledgeTopic = (content: string, fallback: KnowledgeTopicFallback): ParsedKnowledgeTopic => {
  const frontmatterMatch = content.match(FRONTMATTER_PATTERN)
  const declaredFrontmatter = parseBaziKnowledgeRawFrontmatter(content)
  const body = content.slice(frontmatterMatch?.[0].length ?? 0).trim()
  const sections: KnowledgeTopicSection[] = Array.from(body.matchAll(SECTION_PATTERN)).map((match, index, matches) => {
    const heading = match[1].trim()
    const start = match.index ?? 0
    const end = index + 1 < matches.length ? (matches[index + 1].index ?? body.length) : body.length
    const sectionBody = body.slice(start, end)
    const sectionContent = sectionBody.replace(/^#\s+.+\r?\n?/, '').trim()

    return {
      heading,
      content: sectionContent,
    }
  })

  return {
    declaredFrontmatter,
    normalizedFrontmatter: normalizeFrontmatter(declaredFrontmatter, fallback),
    body,
    sections,
  }
}
