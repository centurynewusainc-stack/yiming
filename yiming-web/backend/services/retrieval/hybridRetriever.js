const { loadCatalog } = require('../../modules/knowledgeCatalog');
const { rerankWithConfiguredVectorStore } = require('./vectorReranker');

const normalize = (value) => String(value || '').toLowerCase().normalize('NFKC');
const tokenize = (value) => {
  const text = normalize(value);
  const tokens = new Set(text.match(/[a-z0-9][a-z0-9_-]{1,30}/g) || []);
  for (const sequence of text.match(/[\u3400-\u9fff]{2,}/g) || []) {
    if (sequence.length <= 8) tokens.add(sequence);
    for (let size = 2; size <= Math.min(4, sequence.length); size += 1) {
      for (let index = 0; index <= sequence.length - size; index += 1) tokens.add(sequence.slice(index, index + size));
    }
  }
  return [...tokens].filter((token) => token.length > 1);
};
const countOccurrences = (text, token) => {
  let count = 0; let index = 0;
  while ((index = text.indexOf(token, index)) >= 0 && count < 4) { count += 1; index += token.length; }
  return count;
};

const matchesFilters = (chunk, { editionIds = [], contentLayers = [], reviewStatuses = [] } = {}) => {
  if (contentLayers.length && !contentLayers.includes(chunk.contentLayer || 'modern-explanation')) return false;
  if (reviewStatuses.length && !reviewStatuses.includes(chunk.reviewStatus || 'reviewed')) return false;
  if (editionIds.length) {
    const chunkEditionIds = (chunk.sourceCatalogRefs || []).map((item) => item.editionId).filter(Boolean);
    if (!editionIds.some((editionId) => chunkEditionIds.includes(editionId))) return false;
  }
  return true;
};

const lexicalCandidates = ({ query, method, programSignals = [], chunks, limit = 12, filters = {} }) => {
  const queryTokens = tokenize([query, ...programSignals].join(' '));
  return chunks.flatMap((chunk) => {
    if (method && chunk.domain !== method) return [];
    if (!matchesFilters(chunk, filters)) return [];
    const title = normalize(chunk.title);
    const section = normalize(chunk.section);
    const content = normalize(chunk.content);
    let score = method && chunk.domain === method ? 8 : 0;
    const reasons = method && chunk.domain === method ? [`方法域匹配：${method}`] : [];
    const matched = [];
    for (const token of queryTokens) {
      const titleHits = countOccurrences(title, token);
      const sectionHits = countOccurrences(section, token);
      const contentHits = countOccurrences(content, token);
      if (titleHits) score += titleHits * 6;
      if (sectionHits) score += sectionHits * 2.5;
      if (contentHits) score += Math.min(4, contentHits) * Math.min(2.2, 0.6 + token.length * 0.18);
      if (titleHits || sectionHits || contentHits) matched.push(token);
    }
    if (matched.length === 0) return [];
    reasons.push(`关键词匹配：${matched.sort((a, b) => b.length - a.length).slice(0, 4).join('、')}`);
    return [{ chunk, lexicalScore: score, score, reasons }];
  }).sort((left, right) => right.score - left.score || left.chunk.id.localeCompare(right.chunk.id)).slice(0, limit);
};

const diversify = (candidates, limit) => {
  const perTopic = new Map(); const selected = [];
  for (const candidate of candidates) {
    const count = perTopic.get(candidate.chunk.topicId) || 0;
    if (count >= 2) continue;
    selected.push(candidate); perTopic.set(candidate.chunk.topicId, count + 1);
    if (selected.length >= limit) break;
  }
  return selected;
};

const retrieveKnowledge = async ({ query, method, programSignals = [], limit = 5, allowVector = true, filters = {} }) => {
  const catalog = loadCatalog();
  const lexical = lexicalCandidates({ query, method, programSignals, chunks: catalog.chunks, limit: Math.max(12, limit * 3), filters });
  const vector = allowVector ? await rerankWithConfiguredVectorStore({ query: [query, ...programSignals].join('\n'), method, limit: Math.max(12, limit * 3), filters }) : null;
  let ranked = lexical;
  let mode = 'lexical-metadata-v1';
  if (vector?.length) {
    const vectorById = new Map(vector.map((item) => [item.chunkId, item.score]));
    const maxLexical = Math.max(1, ...lexical.map((item) => item.lexicalScore));
    const candidatesById = new Map(lexical.map((item) => [item.chunk.id, item]));
    for (const item of vector) {
      if (candidatesById.has(item.chunkId)) continue;
      const chunk = catalog.chunks.find((candidate) => candidate.id === item.chunkId && (!method || candidate.domain === method) && matchesFilters(candidate, filters));
      if (chunk) candidatesById.set(chunk.id, { chunk, lexicalScore: 0, score: 0, reasons: [] });
    }
    ranked = [...candidatesById.values()].map((item) => {
      const vectorScore = vectorById.get(item.chunk.id) || 0;
      return { ...item, vectorScore, score: (item.lexicalScore / maxLexical) * 0.65 + vectorScore * 0.35, reasons: [...item.reasons, ...(vectorScore ? [`向量相似度：${vectorScore.toFixed(3)}`] : [])] };
    }).sort((left, right) => right.score - left.score || left.chunk.id.localeCompare(right.chunk.id));
    mode = 'hybrid-metadata-vector-v1';
  }
  return {
    mode,
    policyVersion: catalog.policyVersion,
    results: diversify(ranked, Math.min(8, Math.max(1, limit))).map((item) => ({
      chunkId: item.chunk.id,
      topicId: item.chunk.topicId,
      version: item.chunk.version,
      title: item.chunk.title,
      section: item.chunk.section,
      excerpt: String(item.chunk.content || '').slice(0, 1600),
      score: Number(item.score.toFixed(4)),
      reasons: item.reasons,
      contentLayer: item.chunk.contentLayer || 'modern-explanation',
      licenseStatus: item.chunk.licenseStatus || 'proprietary-project-synthesis',
      reviewStatus: item.chunk.reviewStatus || 'reviewed',
      sourceRefs: item.chunk.sourceRefs || [],
      sourceCatalogRefs: item.chunk.sourceCatalogRefs || [],
    })),
  };
};

module.exports = { diversify, lexicalCandidates, matchesFilters, retrieveKnowledge, tokenize };
