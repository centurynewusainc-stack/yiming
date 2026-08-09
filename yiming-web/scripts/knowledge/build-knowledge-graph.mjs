import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const schema = JSON.parse(fs.readFileSync(path.join(root, 'knowledge', 'graph', 'schema', 'v1.json'), 'utf8'))
const seed = JSON.parse(fs.readFileSync(path.join(root, 'knowledge', 'graph', 'seeds', 'topic-signal-map.json'), 'utf8'))
const output = path.join(root, 'src', 'knowledge', 'generated', 'knowledge-graph.json')
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex')
const signalId = (domain, label) => `signal.${domain}.${hash(label).slice(0, 12)}`
const entities = []
const sources = []
const claims = []
const relations = []
const entityIds = new Set()
const addEntity = (entity) => { if (!entityIds.has(entity.id)) { entityIds.add(entity.id); entities.push(entity) } }

for (const mapping of seed.mappings) {
  const version = hash(JSON.stringify(mapping)).slice(0, 16)
  const methodId = `method.${mapping.domain}`
  addEntity({ id: methodId, entityType: 'method', label: mapping.domain, domain: mapping.domain, version: schema.policyVersion, reviewStatus: 'reviewed' })
  addEntity({ id: mapping.topicId, entityType: 'topic', label: mapping.title, domain: mapping.domain, version, reviewStatus: 'reviewed' })
  const sourceId = `source.${mapping.topicId}`
  const claimId = `claim.${mapping.topicId}`
  sources.push({ id: sourceId, sourceType: 'reviewed_topic', sourceRef: mapping.topicId, version, weight: 0.8, reviewStatus: 'reviewed' })
  claims.push({ id: claimId, statement: mapping.claim, sourceId, confidence: 0.8, conflictGroup: null, version, reviewStatus: 'reviewed' })
  relations.push({ id: `relation.${hash(`${methodId}:HAS_TOPIC:${mapping.topicId}`).slice(0, 20)}`, subjectId: methodId, predicate: 'HAS_TOPIC', objectId: mapping.topicId, claimId, weight: 0.9, version, reviewStatus: 'reviewed' })
  for (const label of mapping.signals) {
    const id = signalId(mapping.domain, label)
    addEntity({ id, entityType: 'program_signal', label, domain: mapping.domain, version, reviewStatus: 'reviewed' })
    relations.push({ id: `relation.${hash(`${id}:EXPLAINED_BY:${mapping.topicId}`).slice(0, 20)}`, subjectId: id, predicate: 'EXPLAINED_BY', objectId: mapping.topicId, claimId, weight: 0.85, version, reviewStatus: 'reviewed' })
  }
}
if (new Set(relations.map((item) => item.id)).size !== relations.length) throw new Error('duplicate graph relation id')
for (const relation of relations) if (!entityIds.has(relation.subjectId) || !entityIds.has(relation.objectId)) throw new Error(`relation references missing entity: ${relation.id}`)
const buildId = `graph_${hash(JSON.stringify({ schema, entities, sources, claims, relations })).slice(0, 20)}`
const graph = { schemaVersion: schema.schemaVersion, policyVersion: schema.policyVersion, buildId, generatedAt: 'deterministic', rules: schema.rules, entities, sources, claims, relations, counts: { entities: entities.length, sources: sources.length, claims: claims.length, relations: relations.length } }
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, `${JSON.stringify(graph, null, 2)}\n`)
console.log(`Built knowledge graph ${buildId}: ${entities.length} entities, ${relations.length} relations`)
