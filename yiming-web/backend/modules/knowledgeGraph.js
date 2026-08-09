const express = require('express');
const { loadGraph } = require('../services/knowledgeGraph/graphStore');
const { queryKnowledgeGraph } = require('../services/knowledgeGraph/queryGraph');

function createKnowledgeGraphRouter() {
  const router = express.Router();
  router.get('/knowledge/graph/status', (req, res) => {
    const graph = loadGraph();
    res.json({ policyVersion: graph.policyVersion, buildId: graph.buildId, buildPending: graph.buildPending, counts: graph.counts, rules: graph.rules });
  });
  router.post('/knowledge/graph/query', (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const entityIds = Array.isArray(body.entityIds) ? body.entityIds.filter((item) => typeof item === 'string').slice(0, 20) : [];
    const terms = Array.isArray(body.terms) ? body.terms.filter((item) => typeof item === 'string').slice(0, 10) : [];
    const domain = ['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry', 'ziwei', 'astrology', 'human-design'].includes(body.domain) ? body.domain : undefined;
    if (entityIds.length === 0 && terms.length === 0) return res.status(400).json({ error: '至少提供一个实体或查询词' });
    res.json(queryKnowledgeGraph({ entityIds, terms, domain, depth: body.depth, limit: body.limit }));
  });
  return router;
}

module.exports = { createKnowledgeGraphRouter };
