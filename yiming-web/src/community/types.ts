export type CommunityCategory = 'relationships' | 'career' | 'wealth' | 'family' | 'wellbeing' | 'general'
export type CommunityContentRating = 'general' | 'sensitive'
export type CommunityTopicStatus = 'draft' | 'pending_review' | 'published' | 'rejected' | 'removed'

export interface CommunityTopic {
  id: string
  authorAlias: string
  title: string
  body: string
  category: CommunityCategory
  contentRating: CommunityContentRating
  status: CommunityTopicStatus
  createdAt: number
  updatedAt: number
  publishedAt: number | null
  reportCount?: number
}

export interface CommunityStatus {
  publicEnabled: boolean
  canModerate: boolean
  policyVersion: string
}

export interface CommunityBlock {
  authorAlias: string
  blockedAt: number
}

export interface CommunityTopicInput {
  title: string
  body: string
  category: CommunityCategory
  contentRating: CommunityContentRating
}
