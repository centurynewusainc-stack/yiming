const configured = () => process.env.KNOWLEDGE_VECTOR_ENABLED === '1' && Boolean(process.env.EMBEDDING_URL) && Boolean(process.env.QDRANT_URL);
const headers = (token) => ({ 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) });

const embedQuery = async (query) => {
  const response = await fetch(process.env.EMBEDDING_URL, {
    method: 'POST',
    headers: headers(process.env.EMBEDDING_API_KEY),
    body: JSON.stringify({ model: process.env.EMBEDDING_MODEL || 'configured-embedding-model', input: [query] }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Embedding provider returned ${response.status}`);
  const body = await response.json();
  const vector = body?.data?.[0]?.embedding || body?.embeddings?.[0];
  if (!Array.isArray(vector) || vector.length === 0) throw new Error('Embedding provider returned no vector');
  return vector;
};

const buildQdrantFilter = ({ method, filters = {} }) => {
  const must = [];
  if (method) must.push({ key: 'domain', match: { value: method } });
  if (filters.editionIds?.length) must.push({ key: 'editionId', match: { any: filters.editionIds } });
  if (filters.contentLayers?.length) must.push({ key: 'contentLayer', match: { any: filters.contentLayers } });
  if (filters.reviewStatuses?.length) must.push({ key: 'reviewStatus', match: { any: filters.reviewStatuses } });
  return must.length ? { must } : undefined;
};

const rerankWithConfiguredVectorStore = async ({ query, method, limit, filters = {} }) => {
  if (!configured()) return null;
  try {
    const vector = await embedQuery(query);
    const collection = encodeURIComponent(process.env.QDRANT_COLLECTION || 'yiming_knowledge_v2');
    const filter = buildQdrantFilter({ method, filters });
    const response = await fetch(`${process.env.QDRANT_URL.replace(/\/$/, '')}/collections/${collection}/points/search`, {
      method: 'POST',
      headers: headers(process.env.QDRANT_API_KEY),
      body: JSON.stringify({
        vector,
        limit,
        with_payload: true,
        ...(filter ? { filter } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Qdrant returned ${response.status}`);
    const body = await response.json();
    return (body.result || []).flatMap((item) => {
      const chunkId = item.payload?.chunkId || item.payload?.chunk_id;
      return typeof chunkId === 'string' && Number.isFinite(item.score) ? [{ chunkId, score: Number(item.score) }] : [];
    });
  } catch (error) {
    console.warn('知识向量重排降级为关键词检索:', error.message);
    return null;
  }
};

module.exports = { buildQdrantFilter, configured, embedQuery, rerankWithConfiguredVectorStore };
