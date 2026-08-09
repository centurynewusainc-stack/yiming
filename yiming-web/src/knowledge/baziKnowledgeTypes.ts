export type KnowledgeDomain = 'bazi' | 'liuyao' | 'qimen' | 'zhougong' | 'palmistry'

export type KnowledgeFrontmatter = {
  title: string
  slug: string
  domain: KnowledgeDomain
  method?: KnowledgeDomain | string
  type: string
  status: string
}

export type KnowledgeTopicSummary = KnowledgeFrontmatter & {
  id: string
}

export type KnowledgeTopicSection = {
  heading: string
  content: string
}

export type KnowledgeTopic = KnowledgeTopicSummary & {
  content: string
  sectionHeadings: string[]
  sections: KnowledgeTopicSection[]
}

export type KnowledgeTopicFallback = {
  domain: KnowledgeDomain
  slug: string
}

export type ParsedKnowledgeTopic = {
  declaredFrontmatter: Partial<KnowledgeFrontmatter> | null
  normalizedFrontmatter: KnowledgeFrontmatter
  body: string
  sections: KnowledgeTopicSection[]
}

export type BaziKnowledgeSource = {
  listTopicFiles: () => string[]
  readTopicFile: (topicFile: string) => string
}

export type KnowledgeValidationIssue =
  | {
      code: 'missing-frontmatter-field'
      topicFile: string
      field: keyof KnowledgeFrontmatter
    }
  | {
      code: 'duplicate-topic-id'
      topicFile: string
      id: string
    }
  | {
      code: 'invalid-domain'
      topicFile: string
      expected: KnowledgeDomain
      actual: string
    }
  | {
      code: 'invalid-method'
      topicFile: string
      expected: KnowledgeDomain
      actual: string
    }
  | {
      code: 'missing-fixed-sections'
      topicFile: string
      missingHeadings: string[]
    }
  | {
      code: 'invalid-section-order'
      topicFile: string
      expectedHeadings: string[]
      actualHeadings: string[]
    }

export type KnowledgeValidationResult = {
  domain: KnowledgeDomain
  valid: boolean
  topicCount: number
  issues: KnowledgeValidationIssue[]
  inputError?: KnowledgeValidationInputError
}

export type KnowledgeValidationInputError = {
  input: 'method'
  expected: KnowledgeDomain
  actual: string
}
