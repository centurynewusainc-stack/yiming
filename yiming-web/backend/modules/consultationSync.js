const express = require('express');
const crypto = require('crypto');
const { loadShareState, saveShareState } = require('./shareStore');
const postgresConsultationStore = require('../db/postgresConsultationStore');
const {
  hasSubstantialChartText,
  sanitizeBasisSignal,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
  sanitizeConsultationSummary,
} = require('./knowledgeTopicTitles');

const createId = (prefix) => `${prefix}_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;

const isNonEmptyString = (value) => typeof value === 'string' && hasSubstantialChartText(value.trim());
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const recordKey = (ownerId, threadId) => `${ownerId}:${threadId}`;

const ALLOWED_PREFERRED_STYLES = new Set(['professional', 'gentle', 'deep']);
const usesPostgres = () => process.env.DATA_STORE === 'postgres' || process.env.CONSULTATION_STORE === 'postgres';

const sanitizePreferredStyle = (value) =>
  isNonEmptyString(value) && ALLOWED_PREFERRED_STYLES.has(value) ? value : undefined;

const sanitizeProse = (value) => (typeof value === 'string' ? sanitizeDisplayProse(value) : value);
const sanitizeSummary = (value) =>
  typeof value === 'string' ? sanitizeConsultationSummary(value) : value;

const toListItem = (record) => {
  const evidenceItems = record.detail && Array.isArray(record.detail.evidence?.items)
    ? sanitizeBasisSignals(record.detail.evidence.items, 5)
    : [];
  return {
    threadId: record.threadId,
    ownerId: record.ownerId,
    method: record.method,
    category: record.category,
    ...(record.preferredStyle ? { preferredStyle: record.preferredStyle } : {}),
    title: sanitizeProse(record.title) || '咨询记录',
    summary: sanitizeSummary(record.summary) || '',
    ...(evidenceItems.length > 0 ? { basisSignals: evidenceItems } : {}),
    isUnlocked: record.isUnlocked,
    updatedAt: record.updatedAt,
  };
};

/** 详情响应与列表同源清洗知识标记，避免云端详情泄漏 slug */
const sanitizeDetailKnowledge = (detail) => {
  if (!isPlainObject(detail)) return detail

  const next = { ...detail }

  if (isPlainObject(next.verdict)) {
    next.verdict = {
      ...next.verdict,
      ...(typeof next.verdict.conclusion === 'string'
        ? { conclusion: sanitizeSummary(next.verdict.conclusion) }
        : {}),
      ...(typeof next.verdict.title === 'string' ? { title: sanitizeProse(next.verdict.title) } : {}),
    }
  }

  if (isPlainObject(next.resultCard)) {
    next.resultCard = {
      ...next.resultCard,
      ...(typeof next.resultCard.headline === 'string'
        ? { headline: sanitizeProse(next.resultCard.headline) }
        : {}),
      ...(typeof next.resultCard.title === 'string'
        ? { title: sanitizeProse(next.resultCard.title) }
        : {}),
      ...(Array.isArray(next.resultCard.items)
        ? {
            items: next.resultCard.items.map((item) => {
              if (!isPlainObject(item)) return item
              return {
                ...item,
                ...(typeof item.label === 'string' ? { label: sanitizeProse(item.label) } : {}),
                ...(typeof item.value === 'string' ? { value: sanitizeProse(item.value) } : {}),
              }
            }),
          }
        : {}),
    }
  }

  if (isPlainObject(next.whyThisMatters)) {
    next.whyThisMatters = {
      ...next.whyThisMatters,
      ...(typeof next.whyThisMatters.text === 'string'
        ? { text: sanitizeSummary(next.whyThisMatters.text) }
        : {}),
      ...(typeof next.whyThisMatters.summary === 'string'
        ? { summary: sanitizeSummary(next.whyThisMatters.summary) }
        : {}),
      ...(typeof next.whyThisMatters.title === 'string'
        ? { title: sanitizeProse(next.whyThisMatters.title) }
        : {}),
      ...(Array.isArray(next.whyThisMatters.reasons)
        ? {
            reasons: next.whyThisMatters.reasons
              .map((item) => (typeof item === 'string' ? sanitizeSummary(item) : item))
              .filter((item) => typeof item !== 'string' || item.length > 0),
          }
        : {}),
    }
  }

  if (isPlainObject(next.timing)) {
    next.timing = {
      ...next.timing,
      ...(typeof next.timing.summary === 'string'
        ? { summary: sanitizeSummary(next.timing.summary) }
        : {}),
      ...(typeof next.timing.title === 'string' ? { title: sanitizeProse(next.timing.title) } : {}),
      ...(Array.isArray(next.timing.reasons)
        ? {
            reasons: next.timing.reasons
              .map((item) => (typeof item === 'string' ? sanitizeSummary(item) : item))
              .filter((item) => typeof item !== 'string' || item.length > 0),
          }
        : {}),
      ...(Array.isArray(next.timing.windows)
        ? {
            windows: next.timing.windows.map((window) => {
              if (!isPlainObject(window)) return window
              return {
                ...window,
                ...(typeof window.label === 'string' ? { label: sanitizeProse(window.label) } : {}),
                ...(typeof window.text === 'string' ? { text: sanitizeSummary(window.text) } : {}),
              }
            }),
          }
        : {}),
    }
  }

  if (isPlainObject(next.evidence)) {
    next.evidence = {
      ...next.evidence,
      ...(typeof next.evidence.title === 'string' ? { title: sanitizeProse(next.evidence.title) } : {}),
      ...(typeof next.evidence.explanation === 'string'
        ? { explanation: sanitizeSummary(next.evidence.explanation) }
        : {}),
      ...(Array.isArray(next.evidence.items)
        ? { items: sanitizeBasisSignals(next.evidence.items, 5) }
        : {}),
    }
  }

  if (isPlainObject(next.translation)) {
    next.translation = {
      ...next.translation,
      ...(typeof next.translation.title === 'string'
        ? { title: sanitizeProse(next.translation.title) }
        : {}),
      ...(typeof next.translation.text === 'string'
        ? { text: sanitizeSummary(next.translation.text) }
        : {}),
    }
  }

  if (Array.isArray(next.warnings)) {
    next.warnings = next.warnings
      .map((item) => (typeof item === 'string' ? sanitizeSummary(item) : item))
      .filter((item) => typeof item !== 'string' || item.length > 0)
  }

  if (Array.isArray(next.actionLinks)) {
    next.actionLinks = next.actionLinks.map((link) => {
      if (!isPlainObject(link)) return link
      let evidence
      if (typeof link.evidence === 'string') {
        evidence = sanitizeBasisSignal(link.evidence) ?? ''
      } else if (Array.isArray(link.evidence)) {
        evidence = sanitizeBasisSignals(link.evidence, 5)
      }
      return {
        ...link,
        ...(typeof link.plainLanguage === 'string'
          ? { plainLanguage: sanitizeSummary(link.plainLanguage) }
          : {}),
        ...(typeof link.action === 'string' ? { action: sanitizeSummary(link.action) } : {}),
        ...(typeof link.label === 'string' ? { label: sanitizeProse(link.label) } : {}),
        ...(evidence !== undefined ? { evidence } : {}),
      }
    })
  }

  return next
}

const toDetailResponse = (record) => ({
  ...record,
  title: sanitizeProse(record.title),
  summary: sanitizeSummary(record.summary),
  detail: sanitizeDetailKnowledge(record.detail),
});

/** 模块级共享记录表：auth 绑定匿名数据时需同步改写 owner，避免内存态盖回磁盘迁移结果 */
const initialState = loadShareState();
const consultationRecords = new Map(
  initialState.consultationRecords.map((record) => [recordKey(record.ownerId, record.threadId), record]),
);

const persistState = () => {
  const currentState = loadShareState();

  saveShareState({
    anonymousUsers: currentState.anonymousUsers,
    shareSnapshots: currentState.shareSnapshots,
    consultationRecords: Array.from(consultationRecords.values()),
  });
};

/** 账号绑定：把匿名 owner 的咨询记录改写为账号 owner；幂等，返回迁移条数 */
const migrateConsultationRecordsOwner = (fromOwnerId, toOwnerId) => {
  if (!isNonEmptyString(fromOwnerId) || !isNonEmptyString(toOwnerId) || fromOwnerId === toOwnerId) {
    return 0;
  }

  if (usesPostgres()) {
    return postgresConsultationStore.migrateConsultationRecordsOwner(fromOwnerId, toOwnerId);
  }

  const sourceKeyPrefix = `${fromOwnerId}:`;
  let migrated = 0;

  for (const record of Array.from(consultationRecords.values())) {
    if (record.ownerId !== fromOwnerId) continue;

    consultationRecords.delete(recordKey(record.ownerId, record.threadId));
    const targetKey = `${toOwnerId}:${record.threadId}`;
    const targetExisting = consultationRecords.get(targetKey);
    // 目标已存在同 thread 记录时保留较新版本，避免迁移覆盖账号侧新数据
    if (targetExisting && targetExisting.updatedAt >= record.updatedAt) {
      continue;
    }
    consultationRecords.set(targetKey, { ...record, ownerId: toOwnerId });
    migrated += 1;
  }

  // 清理可能残留的旧键（防御；正常不会出现 sourceKeyPrefix 键）
  for (const key of Array.from(consultationRecords.keys())) {
    if (key.startsWith(sourceKeyPrefix)) {
      consultationRecords.delete(key);
    }
  }

  if (migrated > 0) {
    persistState();
  }

  return migrated;
};

function createConsultationSyncRouter() {
  const router = express.Router();

  router.post('/consultations/sync', async (req, res, next) => {
    try {
    const { ownerId, thread } = req.body || {};

    if (
      !isNonEmptyString(ownerId) ||
      !isPlainObject(thread) ||
      !isNonEmptyString(thread.threadId) ||
      !isNonEmptyString(thread.method) ||
      !isNonEmptyString(thread.category) ||
      !isNonEmptyString(thread.title) ||
      !isNonEmptyString(thread.summary) ||
      typeof thread.isUnlocked !== 'boolean' ||
      !isPlainObject(thread.detail)
    ) {
      return res.status(400).json({ error: 'Invalid consultation sync payload' });
    }

    const normalizedOwnerId = ownerId.trim();
    const normalizedThreadId = thread.threadId.trim();
    const existingRecord = usesPostgres()
      ? await postgresConsultationStore.getConsultationRecord(normalizedOwnerId, normalizedThreadId)
      : consultationRecords.get(recordKey(normalizedOwnerId, normalizedThreadId));
    // 已解锁记录不可被后到的锁定态 sync 打回（创建/换法异步 sync 可能晚于 unlock）
    if (existingRecord?.isUnlocked === true && thread.isUnlocked !== true) {
      return res.status(200).json({ success: true, recordId: existingRecord.id });
    }

    const clientUpdatedAt =
      typeof thread.updatedAt === 'number' && Number.isFinite(thread.updatedAt) ? thread.updatedAt : null;
    // 拒收更旧的客户端版本，避免晚到的创建 sync 覆盖已换法/已更新记录
    if (
      existingRecord &&
      clientUpdatedAt != null &&
      clientUpdatedAt < existingRecord.updatedAt
    ) {
      return res.status(200).json({ success: true, recordId: existingRecord.id });
    }

    const now = Date.now();
    const preferredStyle =
      sanitizePreferredStyle(thread.preferredStyle) || existingRecord?.preferredStyle || undefined;
    const record = {
      id: existingRecord ? existingRecord.id : createId('consult'),
      ownerId: normalizedOwnerId,
      threadId: normalizedThreadId,
      method: thread.method.trim(),
      category: thread.category.trim(),
      ...(preferredStyle ? { preferredStyle } : {}),
      title: sanitizeProse(thread.title.trim()),
      summary: sanitizeSummary(thread.summary.trim()),
      detail: sanitizeDetailKnowledge(thread.detail),
      isUnlocked: thread.isUnlocked,
      createdAt: existingRecord ? existingRecord.createdAt : now,
      updatedAt: clientUpdatedAt ?? now,
    };

    if (usesPostgres()) {
      await postgresConsultationStore.upsertConsultationRecord(record);
    } else {
      consultationRecords.set(recordKey(record.ownerId, record.threadId), record);
      persistState();
    }
    res.status(existingRecord ? 200 : 201).json({ success: true, recordId: record.id });
    } catch (error) {
      next(error);
    }
  });

  router.get('/consultations/:threadId', async (req, res, next) => {
    try {
    const threadId = typeof req.params.threadId === 'string' ? req.params.threadId.trim() : '';
    const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';

    if (!isNonEmptyString(ownerId)) {
      return res.status(400).json({ error: 'ownerId query is required' });
    }

    const record = usesPostgres()
      ? await postgresConsultationStore.getConsultationRecord(ownerId, threadId)
      : consultationRecords.get(recordKey(ownerId, threadId));

    if (!record || record.ownerId !== ownerId) {
      return res.status(404).json({ error: 'Consultation record not found' });
    }

    res.json(toDetailResponse(record));
    } catch (error) {
      next(error);
    }
  });

  router.get('/consultations', async (req, res, next) => {
    try {
    const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';

    if (!isNonEmptyString(ownerId)) {
      return res.status(400).json({ error: 'ownerId query is required' });
    }

    const records = usesPostgres()
      ? (await postgresConsultationStore.listConsultationRecords(ownerId)).map(toListItem)
      : Array.from(consultationRecords.values())
          .filter((record) => record.ownerId === ownerId)
          .sort((left, right) => right.updatedAt - left.updatedAt)
          .map(toListItem);

    res.json(records);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createConsultationSyncRouter, migrateConsultationRecordsOwner };
