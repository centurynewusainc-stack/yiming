export type KnowledgeBook = {
  id: string
  title: string
  domains: string[]
  workStatus: string
  reviewStatus: string
}
export type KnowledgeEdition = {
  id: string
  bookId: string
  label: string
  licenseStatus: string
  ingestAllowed: boolean
  reviewStatus: string
}
export type KnowledgeCatalogTopic = {
  topicId: string
  version: string
  domain: string
  title: string
  summary: string
  contentLayer: string
  licenseStatus: string
  reviewStatus: string
  applicability: string
  status: string
  sourceRefs: string[]
}
export type KnowledgeCatalogResponse = {
  policyVersion: string
  buildPending: boolean
  books: KnowledgeBook[]
  editions: KnowledgeEdition[]
  topics: KnowledgeCatalogTopic[]
  manifest: {
    buildId: string | null
    counts: Record<string, number>
    vectorizationEligible: boolean
    vectorizationBlockers: string[]
    delta?: { added: string[]; changed: string[]; removed: string[] }
  }
}
export type KnowledgeTopicDetail = {
  topic: KnowledgeCatalogTopic
  chunks: Array<{
    id: string
    section: string
    content: string
    contentHash?: string
    contentLayer: string
    licenseStatus: string
    reviewStatus: string
  }>
}
export type RetrievalStatus = {
  rollout: {
    candidateEnabled: boolean
    activeMode: string
    candidateMode: string
    requiredMetrics: Record<string, number>
    reason: string
  }
  lastEvaluation: null | {
    evaluatedAt: string
    mode: string
    metrics: Record<string, number>
  }
}
export type RetrievalPreview = {
  runId: string
  mode: string
  filters: RetrievalFilters
  results: Array<{
    chunkId: string
    topicId: string
    version: string
    title: string
    section: string
    excerpt: string
    score: number
    reasons: string[]
    contentLayer: string
    reviewStatus: string
    sourceCatalogRefs: Array<{ bookId?: string; editionId?: string; locator?: Record<string, string> }>
  }>
}
export type RetrievalFilters = { editionIds?: string[]; contentLayers?: string[]; reviewStatuses?: string[] }
export type KnowledgePassage = { passageId: string; bookId: string; editionId: string; domain: string; locator: Record<string,string>; originalText: string; normalizedText: string; translation: string|null; modernExplanation: string|null; licenseStatus: string; reviewStatus: string; contentHash: string; chunkIds: string[] }
export type KnowledgePassageResponse = { passages: KnowledgePassage[]; total: number }
export type KnowledgeOcrItem={passageId:string;bookId:string;editionId:string;domain:string;locator:Record<string,string>;imageRef:string;ocrText:string;correctedText:string;ocrConfidence:number;decision:'pending'|'approved'|'rejected';reviewer:string|null;reviewedAt:string|null;sourcePath:string}
export type KnowledgeOcrResponse={items:KnowledgeOcrItem[];total:number;counts:{pending:number;approved:number;rejected:number}}
export type TextImportSuggestion = { id:string; segmentId:string; originalText:string; proposedText:string; reason:string; confidence:number }
export type KnowledgeTextImport = { id:string; title:string; bookId:string; editionLabel:string; domain:string; sourceUrl:string; sourceLabel:string; rightsBasis:'public_domain_verified'|'licensed'|'user_provided_review_required'; sourceFormat:'plain_text'|'markdown'; status:'draft'|'correction_ready'|'reviewed'|'rejected'; contentHash:string; segments:Array<{id:string;index:number;originalText:string}>; suggestions:TextImportSuggestion[]; processedSegmentIds:string[]; appliedCorrections:Record<string,string>; correctionModelId:string|null; promptVersion:string|null; createdAt:number; updatedAt:number }
export type KnowledgeTextImportExport = { schemaVersion:number; importId:string; title:string; bookId:string; editionId:string|null; editionLabel:string; domain:string; source:{url:string;label:string;rightsBasis:string;accessedAt:string}; chapters:Array<{id:string;title:string;order:number;paragraphCount:number}>; passages:Array<Record<string,unknown>>; duplicates:Array<{passageId:string;duplicateOf:string;segmentId:string}>; gate:{publishAllowed:boolean;blockers:string[];requiredCommands:string[]} }
