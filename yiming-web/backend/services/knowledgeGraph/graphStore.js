const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..', '..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const sourceGraph = () => {
  const schema = readJson(path.join(root, 'knowledge', 'graph', 'schema', 'v1.json'));
  const seed = readJson(path.join(root, 'knowledge', 'graph', 'seeds', 'topic-signal-map.json'));
  const entities = []; const sources = []; const claims = []; const relations = []; const ids = new Set();
  const add = (item) => { if (!ids.has(item.id)) { ids.add(item.id); entities.push(item); } };
  for (const mapping of seed.mappings) {
    const version = hash(JSON.stringify(mapping)).slice(0, 16);
    const methodId = `method.${mapping.domain}`;
    add({ id: methodId, entityType: 'method', label: mapping.domain, domain: mapping.domain, version: schema.policyVersion, reviewStatus: 'reviewed' });
    add({ id: mapping.topicId, entityType: 'topic', label: mapping.title, domain: mapping.domain, version, reviewStatus: 'reviewed' });
    const sourceId = `source.${mapping.topicId}`; const claimId = `claim.${mapping.topicId}`;
    sources.push({ id: sourceId, sourceType: 'reviewed_topic', sourceRef: mapping.topicId, version, weight: 0.8, reviewStatus: 'reviewed' });
    claims.push({ id: claimId, statement: mapping.claim, sourceId, confidence: 0.8, conflictGroup: null, version, reviewStatus: 'reviewed' });
    relations.push({ id: `relation.${hash(`${methodId}:HAS_TOPIC:${mapping.topicId}`).slice(0, 20)}`, subjectId: methodId, predicate: 'HAS_TOPIC', objectId: mapping.topicId, claimId, weight: 0.9, version, reviewStatus: 'reviewed' });
    for (const label of mapping.signals) {
      const signalId = `signal.${mapping.domain}.${hash(label).slice(0, 12)}`;
      add({ id: signalId, entityType: 'program_signal', label, domain: mapping.domain, version, reviewStatus: 'reviewed' });
      relations.push({ id: `relation.${hash(`${signalId}:EXPLAINED_BY:${mapping.topicId}`).slice(0, 20)}`, subjectId: signalId, predicate: 'EXPLAINED_BY', objectId: mapping.topicId, claimId, weight: 0.85, version, reviewStatus: 'reviewed' });
    }
  }
  return { schemaVersion: schema.schemaVersion, policyVersion: schema.policyVersion, buildId: null, generatedAt: null, buildPending: true, rules: schema.rules, entities, sources, claims, relations, counts: { entities: entities.length, sources: sources.length, claims: claims.length, relations: relations.length } };
};
const loadGraph = () => {
  try { return { ...readJson(path.join(root, 'src', 'knowledge', 'generated', 'knowledge-graph.json')), buildPending: false }; }
  catch { return sourceGraph(); }
};

module.exports = { loadGraph, sourceGraph };
