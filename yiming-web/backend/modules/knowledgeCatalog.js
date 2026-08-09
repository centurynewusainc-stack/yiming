const fs = require('fs');
const path = require('path');
const express = require('express');

const root = path.join(__dirname, '..', '..');
const sourceCatalogPath = path.join(root, 'knowledge', 'books', 'catalog.json');
const generatedDir = path.join(root, 'src', 'knowledge', 'generated');
const ocrStagingDir = path.join(root, 'knowledge', 'books', 'ocr-staging');
const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const filesBelow = (dir, suffix) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? filesBelow(path.join(dir, entry.name), suffix) : entry.name.endsWith(suffix) ? [path.join(dir, entry.name)] : []) : [];
const loadOcrItems = () => filesBelow(ocrStagingDir, '.jsonl').sort().flatMap((file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => ({ ...JSON.parse(line), sourcePath: path.relative(root, file) })));
const adminEmails = () => new Set((process.env.KNOWLEDGE_ADMIN_EMAILS || '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean));
const canReview = (user) => {
  const allowlist = adminEmails();
  if (allowlist.size === 0) return process.env.NODE_ENV !== 'production';
  return allowlist.has(String(user.email || '').toLowerCase());
};
const requireReviewer = async (req, res, requireUser) => {
  const user = await requireUser(req, res);
  if (!user) return null;
  if (!canReview(user)) { res.status(403).json({ error: '当前账号没有知识审阅权限' }); return null; }
  return user;
};
const loadCatalog = () => {
  const source = readJson(sourceCatalogPath, { policyVersion: 'destiny-knowledge-v2', books: [], editions: [] });
  const generatedCatalog = readJson(path.join(generatedDir, 'knowledge-catalog.json'), null);
  const generatedTopics = readJson(path.join(generatedDir, 'knowledge-topics.json'), { schemaVersion: 0, topics: [] });
  const generatedChunks = readJson(path.join(generatedDir, 'knowledge-chunks.json'), { schemaVersion: 0, chunks: [] });
  const manifest = readJson(path.join(generatedDir, 'knowledge-build-manifest.json'), null);
  const topics = generatedCatalog?.topics || generatedTopics.topics.map((topic) => ({
    ...topic,
    summary: topic.summary || '',
    contentLayer: topic.contentLayer || 'modern-explanation',
    licenseStatus: topic.licenseStatus || 'proprietary-project-synthesis',
    reviewStatus: topic.reviewStatus || 'reviewed',
    applicability: topic.applicability || 'program-facts-only',
    status: topic.status || 'active',
    sourceCatalogRefs: (topic.sourceRefs || []).flatMap((title) => {
      const book = source.books.find((item) => item.title === title);
      return book ? [{ bookId: book.id, relation: 'reference', locatorStatus: 'unverified' }] : [];
    }),
  }));
  return {
    policyVersion: source.policyVersion,
    buildPending: !generatedCatalog || generatedTopics.schemaVersion < 2 || generatedChunks.schemaVersion < 2,
    books: source.books,
    editions: source.editions,
    topics,
    chunks: generatedChunks.chunks,
    passages: generatedCatalog?.passages || [],
    ocrItems: loadOcrItems(),
    manifest: manifest || {
      schemaVersion: 2,
      buildId: null,
      generatedAt: null,
      counts: { books: source.books.length, editions: source.editions.length, topics: topics.length, chunks: generatedChunks.chunks.length },
      vectorizationEligible: false,
      vectorizationBlockers: ['catalog-build-not-run', 'editions-unverified', 'retrieval-evaluation-not-passed'],
    },
  };
};

function createKnowledgeCatalogRouter({ requireUser }) {
  const router = express.Router();
  router.get('/knowledge/catalog', async (req, res, next) => { try {
    const user = await requireReviewer(req, res, requireUser); if (!user) return;
    const catalog = loadCatalog();
    res.json({ policyVersion: catalog.policyVersion, buildPending: catalog.buildPending, books: catalog.books, editions: catalog.editions, topics: catalog.topics, manifest: catalog.manifest });
  } catch (error) { next(error); } });
  router.get('/knowledge/catalog/topics/:topicId', async (req, res, next) => { try {
    const user = await requireReviewer(req, res, requireUser); if (!user) return;
    const catalog = loadCatalog();
    const topic = catalog.topics.find((item) => item.topicId === req.params.topicId);
    if (!topic) return res.status(404).json({ error: '知识主题不存在' });
    const chunks = catalog.chunks.filter((item) => item.topicId === topic.topicId).map((chunk) => ({
      ...chunk,
      contentLayer: chunk.contentLayer || topic.contentLayer,
      licenseStatus: chunk.licenseStatus || topic.licenseStatus,
      reviewStatus: chunk.reviewStatus || topic.reviewStatus,
    }));
    res.json({ topic, chunks });
  } catch (error) { next(error); } });
  router.get('/knowledge/catalog/passages', async (req, res, next) => { try {
    const user = await requireReviewer(req, res, requireUser); if (!user) return;
    const catalog = loadCatalog(); const domain = typeof req.query.domain === 'string' ? req.query.domain : '';
    const passages = catalog.passages.filter((item) => item.bookId && (!domain || item.domain === domain)).slice(0, 500).map((item) => ({ passageId: item.passageId, bookId: item.bookId, editionId: item.editionId, domain: item.domain, locator: item.locator, originalText: String(item.originalText || '').slice(0, 1200), normalizedText: String(item.normalizedText || '').slice(0, 1200), translation: item.translation ? String(item.translation).slice(0,1200) : null, modernExplanation: item.modernExplanation ? String(item.modernExplanation).slice(0,1200) : null, licenseStatus: item.licenseStatus, reviewStatus: item.reviewStatus, contentHash: item.contentHash, chunkIds: item.chunkIds || [] }));
    res.json({ passages, total: passages.length });
  } catch (error) { next(error); } });
  router.get('/knowledge/catalog/ocr-batches', async (req, res, next) => { try {
    const user = await requireReviewer(req, res, requireUser); if (!user) return;
    const items = loadCatalog().ocrItems.slice(0, 500).map((item) => ({ passageId:item.passageId,bookId:item.bookId,editionId:item.editionId,domain:item.domain,locator:item.locator,imageRef:item.imageRef,ocrText:String(item.ocrText||'').slice(0,2000),correctedText:String(item.correctedText||'').slice(0,2000),ocrConfidence:item.ocrConfidence,decision:item.decision,reviewer:item.reviewer||null,reviewedAt:item.reviewedAt||null,sourcePath:item.sourcePath }));
    res.json({items,total:items.length,counts:{pending:items.filter((item)=>item.decision==='pending').length,approved:items.filter((item)=>item.decision==='approved').length,rejected:items.filter((item)=>item.decision==='rejected').length}});
  } catch (error) { next(error); } });
  router.get('/knowledge/retrieval/status', async (req, res, next) => { try {
    const user = await requireReviewer(req, res, requireUser); if (!user) return;
    const rollout = readJson(path.join(root, 'knowledge', 'evaluations', 'retrieval-rollout.json'), null);
    const lastEvaluation = readJson(path.join(root, 'knowledge', 'evaluations', 'retrieval-last-result.json'), null);
    res.json({ rollout, lastEvaluation });
  } catch (error) { next(error); } });
  return router;
}

module.exports = { canReview, createKnowledgeCatalogRouter, loadCatalog };
