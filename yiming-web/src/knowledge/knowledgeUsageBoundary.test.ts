import { describe, expect, it } from 'vitest'

import {
  KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION,
  KNOWLEDGE_USAGE_BOUNDARY_GAME,
  withKnowledgeUsageBoundary,
} from './knowledgeUsageBoundary'

describe('knowledgeUsageBoundary', () => {
  it('appends consultation boundary by default', () => {
    const text = withKnowledgeUsageBoundary('主题正文')
    expect(text).toContain('主题正文')
    expect(text).toContain(KNOWLEDGE_USAGE_BOUNDARY_CONSULTATION)
    expect(text).toContain('divinationBasis.coreSignals')
  })

  it('uses game-safe boundary without coreSignals write requirement', () => {
    const text = withKnowledgeUsageBoundary('主题正文', 'game')
    expect(text).toContain(KNOWLEDGE_USAGE_BOUNDARY_GAME)
    expect(text).toMatch(/解盘正文点明/)
    expect(text).not.toContain('请在 divinationBasis.coreSignals 中用')
  })
})
