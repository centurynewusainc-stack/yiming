import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd(); const knowledgeDir = path.join(root, 'knowledge'); const generatedDir = path.join(root, 'src', 'knowledge', 'generated')
const chunksOutput = path.join(generatedDir, 'knowledge-chunks.json'); const topicsOutput = path.join(generatedDir, 'knowledge-topics.json'); const catalogOutput = path.join(generatedDir, 'knowledge-catalog.json'); const manifestOutput = path.join(generatedDir, 'knowledge-build-manifest.json')
const sourceCatalogPath = path.join(knowledgeDir, 'books', 'catalog.json'); const bookContentDir = path.join(knowledgeDir, 'books', 'content'); const evaluationPath = path.join(knowledgeDir, 'evaluations', 'retrieval-last-result.json')
const domains = ['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry', 'ziwei', 'astrology', 'human-design']
const required = ['title', 'slug', 'domain', 'method', 'id', 'summary', 'sourceType', 'sourceRefs', 'contentLayer', 'license', 'reviewStatus', 'applicability']
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex')
const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback } }
const filesBelow = (dir, suffix) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? filesBelow(path.join(dir, entry.name), suffix) : entry.name.endsWith(suffix) ? [path.join(dir, entry.name)] : []) : []
const parseTheme = (raw, file) => {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!match) throw new Error(`${file}: missing frontmatter`)
  const meta = {}; let listKey = ''
  for (const line of match[1].split('\n')) { const list = line.match(/^\s+-\s+(.+)$/); if (list && listKey) { meta[listKey].push(list[1].trim()); continue } const pair = line.match(/^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/); if (!pair) continue; listKey = pair[1]; meta[listKey] = pair[2] ? pair[2].trim() : [] }
  for (const key of required) if (!meta[key] || (Array.isArray(meta[key]) && !meta[key].length)) throw new Error(`${file}: missing ${key}`)
  const sections = match[2].split(/^# /m).slice(1).map((part) => { const [heading, ...body] = part.split('\n'); return { heading: heading.trim(), content: body.join('\n').trim() } }).filter((item) => item.content)
  if (!sections.length) throw new Error(`${file}: no non-empty sections`)
  return { ...meta, sourceRefs: Array.isArray(meta.sourceRefs) ? meta.sourceRefs : [meta.sourceRefs], sections }
}

const sourceCatalog = readJson(sourceCatalogPath, null)
if (!sourceCatalog || sourceCatalog.policyVersion !== 'destiny-knowledge-v2' || sourceCatalog.schemaVersion < 2) throw new Error('knowledge/books/catalog.json: invalid schema or policy version')
const bookById = new Map(sourceCatalog.books.map((book) => [book.id, book])); const bookByTitle = new Map(sourceCatalog.books.map((book) => [book.title, book])); const editionById = new Map(sourceCatalog.editions.map((edition) => [edition.id, edition])); const editionsByBook = new Map()
for (const edition of sourceCatalog.editions) { if (!bookById.has(edition.bookId)) throw new Error(`edition ${edition.id}: unknown bookId`); editionsByBook.set(edition.bookId, [...(editionsByBook.get(edition.bookId) || []), edition]) }
if (bookByTitle.size !== sourceCatalog.books.length || bookById.size !== sourceCatalog.books.length) throw new Error('duplicate book id or title')
if (editionById.size !== sourceCatalog.editions.length) throw new Error('duplicate edition id')

const chunks = []; const topics = []; const catalogPassages = []
for (const domain of domains) {
  const dir = path.join(knowledgeDir, domain, 'themes'); if (!fs.existsSync(dir)) continue
  for (const name of fs.readdirSync(dir).filter((item) => item.endsWith('.md')).sort()) {
    const file = path.join(dir, name); const relativeFile = path.relative(root, file); const raw = fs.readFileSync(file, 'utf8'); const topic = parseTheme(raw, relativeFile)
    if (topic.domain !== domain || topic.method !== domain || !topic.id.startsWith(`${domain}.`)) throw new Error(`${file}: inconsistent domain/method/id`)
    if (topic.contentLayer !== 'modern-explanation') throw new Error(`${file}: theme files must be explicit modern-explanation`)
    const sourceCatalogRefs = topic.sourceRefs.map((title) => { const book = bookByTitle.get(title); if (!book) throw new Error(`${file}: unresolved sourceRef ${title}`); const editions = editionsByBook.get(book.id) || []; return { bookId: book.id, ...(editions.length === 1 ? { editionId: editions[0].id } : {}), relation: 'reference', locatorStatus: 'unverified' } })
    const version = hash(raw).slice(0, 16)
    topics.push({ topicId: topic.id, version, domain, title: topic.title, summary: topic.summary, contentLayer: topic.contentLayer, licenseStatus: topic.license, reviewStatus: topic.reviewStatus, applicability: topic.applicability, status: topic.status, sourcePath: relativeFile, sourceRefs: topic.sourceRefs, sourceCatalogRefs })
    for (const section of topic.sections) { const id = `${topic.id}.${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`; const contentHash = hash(section.content).slice(0, 24); const chunk = { id, topicId: topic.id, version, domain, title: topic.title, section: section.heading, content: section.content, contentHash, contentLayer: topic.contentLayer, licenseStatus: topic.license, reviewStatus: topic.reviewStatus, applicability: topic.applicability, sourceRefs: topic.sourceRefs, sourceCatalogRefs }; chunks.push(chunk); catalogPassages.push({ id: `passage.${id}`, topicId: topic.id, section: section.heading, contentLayer: topic.contentLayer, originalText: null, normalizedText: null, translation: null, modernExplanationChunkId: id, applicability: topic.applicability, conflictNotes: section.heading === 'Common Misreadings' ? '本节记录常见误读，不代表原典冲突观点。' : '', contentHash, licenseStatus: topic.license, reviewStatus: topic.reviewStatus, sourceCatalogRefs }) }
  }
}

const ingestedPassageIds = new Set()
for (const file of filesBelow(bookContentDir, '.jsonl').sort()) {
  for (const [lineIndex, line] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
    if (!line.trim()) continue; let passage; try { passage = JSON.parse(line) } catch { throw new Error(`${path.relative(root, file)}:${lineIndex + 1}: invalid JSON`) }
    const requiredFields = ['passageId','bookId','editionId','domain','locator','originalText','normalizedText','licenseStatus','reviewStatus']; for (const field of requiredFields) if (passage[field] === undefined || passage[field] === '') throw new Error(`${path.relative(root, file)}:${lineIndex + 1}: missing ${field}`)
    if (!/^[a-z0-9][a-z0-9._-]{5,200}$/.test(passage.passageId) || ingestedPassageIds.has(passage.passageId)) throw new Error(`${file}: invalid or duplicate passageId ${passage.passageId}`); ingestedPassageIds.add(passage.passageId)
    const book = bookById.get(passage.bookId); const edition = editionById.get(passage.editionId)
    if (!book || !edition || edition.bookId !== book.id) throw new Error(`${file}: unresolved book/edition for ${passage.passageId}`)
    if (!edition.ingestAllowed || edition.licenseStatus === 'unverified' || edition.reviewStatus !== 'reviewed') throw new Error(`${file}: edition ${edition.id} is not allowed for ingestion`)
    if (!domains.includes(passage.domain) || !book.domains.includes(passage.domain)) throw new Error(`${file}: invalid domain ${passage.domain}`)
    if (!passage.locator || typeof passage.locator !== 'object' || Array.isArray(passage.locator) || !Object.keys(passage.locator).length) throw new Error(`${file}: passage locator required`)
    if (passage.reviewStatus !== 'reviewed' || passage.licenseStatus !== edition.licenseStatus) throw new Error(`${file}: passage review/license does not match approved edition`)
    const contentHash = hash(JSON.stringify({ originalText: passage.originalText, normalizedText: passage.normalizedText, translation: passage.translation || null, modernExplanation: passage.modernExplanation || null })).slice(0, 24); const version = contentHash.slice(0, 16)
    const sourceCatalogRefs = [{ bookId: book.id, editionId: edition.id, relation: 'quotation', locatorStatus: 'verified', locator: passage.locator }]
    const layers = [{ suffix: 'original', label: 'Original', contentLayer: 'original', content: passage.normalizedText || passage.originalText }, ...(passage.translation ? [{ suffix: 'translation', label: 'Translation', contentLayer: 'translation', content: passage.translation }] : []), ...(passage.modernExplanation ? [{ suffix: 'modern-explanation', label: 'Modern Explanation', contentLayer: 'modern-explanation', content: passage.modernExplanation }] : [])]
    const chunkIds = []
    for (const layer of layers) { const id = `book.${passage.passageId}.${layer.suffix}`; chunkIds.push(id); chunks.push({ id, passageId: passage.passageId, topicId: `book-passage.${passage.passageId}`, version, domain: passage.domain, title: book.title, section: layer.label, content: layer.content, contentHash: hash(layer.content).slice(0, 24), contentLayer: layer.contentLayer, licenseStatus: passage.licenseStatus, reviewStatus: passage.reviewStatus, applicability: 'reviewed-source-passage', sourceRefs: [book.title], sourceCatalogRefs }) }
    catalogPassages.push({ ...passage, contentHash, version, chunkIds, sourceCatalogRefs, sourcePath: path.relative(root, file) })
  }
}

if (new Set(chunks.map((chunk) => chunk.id)).size !== chunks.length) throw new Error('duplicate chunk id'); if (new Set(topics.map((topic) => topic.topicId)).size !== topics.length) throw new Error('duplicate topic id')
const previousChunksData = readJson(chunksOutput, { chunks: [] }); const previousManifest = readJson(manifestOutput, null); const previousById = new Map((previousChunksData.chunks || []).map((chunk) => [chunk.id, chunk])); const nextById = new Map(chunks.map((chunk) => [chunk.id, chunk])); const contentHashOf = (chunk) => chunk.contentHash || hash(chunk.content || '').slice(0, 24)
const added = chunks.filter((chunk) => !previousById.has(chunk.id)).map((chunk) => chunk.id); const changed = chunks.filter((chunk) => previousById.has(chunk.id) && contentHashOf(previousById.get(chunk.id)) !== chunk.contentHash).map((chunk) => chunk.id); const removed = [...previousById.keys()].filter((id) => !nextById.has(id)); const unchanged = chunks.length - added.length - changed.length
const invalidatedRefs = [...changed, ...removed].map((id) => ({ chunkId: id, previousVersion: previousById.get(id)?.version || 'unknown', reason: removed.includes(id) ? 'removed' : 'content-changed' }))
const evaluation = readJson(evaluationPath, null); const metrics = evaluation?.metrics || {}; const evaluationPassed = metrics.recallAt3 >= 0.9 && metrics.mrr >= 0.82 && metrics.forbiddenHitRate === 0 && metrics.recallAt3 - (metrics.baselineRecallAt3 ?? metrics.baselineRecall ?? 0) >= 0.02
const vectorizationBlockers = [...(!catalogPassages.some((item) => item.bookId) ? ['no-ingested-passages'] : []), ...(!evaluationPassed ? ['retrieval-evaluation-not-passed'] : [])]
const buildId = `knowledge_${hash(JSON.stringify({ books: sourceCatalog.books, editions: sourceCatalog.editions, topics, chunks: chunks.map(({ id, contentHash, version }) => ({ id, contentHash, version })) })).slice(0, 20)}`
const manifest = { schemaVersion: 3, policyVersion: sourceCatalog.policyVersion, buildId, previousBuildId: previousManifest?.buildId || null, generatedAt: 'deterministic', counts: { books: sourceCatalog.books.length, editions: sourceCatalog.editions.length, topics: topics.length, passages: catalogPassages.length, ingestedBookPassages: ingestedPassageIds.size, chunks: chunks.length, added: added.length, changed: changed.length, removed: removed.length, unchanged }, delta: { added, changed, removed, invalidatedRefs }, vectorizationEligible: vectorizationBlockers.length === 0, vectorizationBlockers }
fs.mkdirSync(generatedDir, { recursive: true }); fs.writeFileSync(chunksOutput, `${JSON.stringify({ schemaVersion: 3, policyVersion: sourceCatalog.policyVersion, buildId, generatedAt: 'deterministic', chunks }, null, 2)}\n`); fs.writeFileSync(topicsOutput, `${JSON.stringify({ schemaVersion: 2, policyVersion: sourceCatalog.policyVersion, buildId, generatedAt: 'deterministic', topics }, null, 2)}\n`); fs.writeFileSync(catalogOutput, `${JSON.stringify({ schemaVersion: 2, policyVersion: sourceCatalog.policyVersion, buildId, generatedAt: 'deterministic', books: sourceCatalog.books, editions: sourceCatalog.editions, topics, passages: catalogPassages }, null, 2)}\n`); fs.writeFileSync(manifestOutput, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Built ${chunks.length} knowledge chunks, ${topics.length} topics, ${ingestedPassageIds.size} ingested book passages and ${sourceCatalog.books.length} book records (${added.length} added, ${changed.length} changed, ${removed.length} removed)`)
