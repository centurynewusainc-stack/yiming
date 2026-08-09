import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { buildQdrantFilter } = require('./vectorReranker');
const { lexicalCandidates, matchesFilters, retrieveKnowledge } = require('./hybridRetriever');

const projectEdition = 'edition.yiming-method-quality-handbook.2026-08';

describe('knowledge retrieval stream filters', () => {
  it('filters chunks by edition, content layer and review state', () => {
    const chunk = {
      contentLayer: 'original',
      reviewStatus: 'reviewed',
      sourceCatalogRefs: [{ editionId: projectEdition }],
    };
    expect(matchesFilters(chunk, { editionIds: [projectEdition], contentLayers: ['original'], reviewStatuses: ['reviewed'] })).toBe(true);
    expect(matchesFilters(chunk, { contentLayers: ['translation'] })).toBe(false);
    expect(matchesFilters(chunk, { editionIds: ['edition.other'] })).toBe(false);
  });

  it('does not mix modern explanation into an original-text lexical stream', () => {
    const base = { domain: 'bazi', title: '时间政策', section: '一', topicId: 'topic', version: '1', sourceCatalogRefs: [{ editionId: projectEdition }], reviewStatus: 'reviewed' };
    const results = lexicalCandidates({
      query: '民用时间', method: 'bazi', limit: 5,
      filters: { editionIds: [projectEdition], contentLayers: ['original'] },
      chunks: [
        { ...base, id: 'original', contentLayer: 'original', content: '保留民用时间。' },
        { ...base, id: 'modern', contentLayer: 'modern-explanation', content: '解释民用时间。' },
      ],
    });
    expect(results.map((item) => item.chunk.id)).toEqual(['original']);
  });

  it('retrieves the reviewed project-owned passage with traceable edition metadata', async () => {
    const result = await retrieveKnowledge({ query: '民用时间 UTC 静默覆盖', method: 'bazi', allowVector: false, filters: { editionIds: [projectEdition], contentLayers: ['original'], reviewStatuses: ['reviewed'] } });
    expect(result.results).toHaveLength(1);
    expect(result.results[0].chunkId).toContain('time-policy.001.original');
    expect(result.results[0].sourceCatalogRefs[0].editionId).toBe(projectEdition);
  });

  it('builds the same filters for Qdrant vector retrieval', () => {
    expect(buildQdrantFilter({ method: 'bazi', filters: { editionIds: [projectEdition], contentLayers: ['original'] } })).toEqual({ must: [
      { key: 'domain', match: { value: 'bazi' } },
      { key: 'editionId', match: { any: [projectEdition] } },
      { key: 'contentLayer', match: { any: ['original'] } },
    ] });
  });
});
