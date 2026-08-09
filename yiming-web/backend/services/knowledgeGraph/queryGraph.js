const { loadGraph } = require('./graphStore');

const queryKnowledgeGraph = ({ entityIds = [], terms = [], domain, depth = 1, limit = 80 }) => {
  const graph = loadGraph();
  const allowedDepth = Math.min(graph.rules.maxQueryDepth, Math.max(1, Number(depth) || 1));
  const normalizedTerms = terms.map((item) => String(item).trim().toLowerCase()).filter(Boolean).slice(0, 10);
  const selected = new Set(entityIds.filter((id) => graph.entities.some((entity) => entity.id === id)).slice(0, 20));
  for (const entity of graph.entities) {
    if (domain && entity.domain !== domain) continue;
    if (normalizedTerms.some((term) => entity.label.toLowerCase().includes(term) || entity.id.toLowerCase().includes(term))) selected.add(entity.id);
  }
  let frontier = [...selected]; const relationIds = new Set();
  for (let level = 0; level < allowedDepth && frontier.length; level += 1) {
    const next = [];
    for (const relation of graph.relations) {
      if (relation.reviewStatus !== 'reviewed' && relation.reviewStatus !== 'published') continue;
      if (!frontier.includes(relation.subjectId) && !frontier.includes(relation.objectId)) continue;
      relationIds.add(relation.id);
      for (const id of [relation.subjectId, relation.objectId]) if (!selected.has(id)) { selected.add(id); next.push(id); }
      if (relationIds.size >= limit) break;
    }
    frontier = next;
  }
  const relations = graph.relations.filter((item) => relationIds.has(item.id)).slice(0, limit);
  const claimIds = new Set(relations.map((item) => item.claimId));
  const claims = graph.claims.filter((item) => claimIds.has(item.id));
  const sourceIds = new Set(claims.map((item) => item.sourceId));
  return {
    policyVersion: graph.policyVersion,
    buildId: graph.buildId,
    buildPending: graph.buildPending,
    depth: allowedDepth,
    entities: graph.entities.filter((item) => selected.has(item.id)),
    relations,
    claims,
    sources: graph.sources.filter((item) => sourceIds.has(item.id)),
    constraints: { conclusionOutputAllowed: false, llmMayPublish: false },
  };
};

module.exports = { queryKnowledgeGraph };
