const express = require('express');
const postgresAuthStore = require('../db/postgresAuthStore');
const { isPostgresConfigured } = require('../db');
const { executeConsultationPipeline } = require('../orchestrator/pipeline');
const { persistFailure, persistRun } = require('../orchestrator/auditStore');
const { POLICY, normalizeRequest } = require('../orchestrator/protocol');

const tokenFrom = (req) => {
  const cookie = req.get('Cookie') || '';
  const item = cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('yiming_session='));
  return item ? decodeURIComponent(item.slice('yiming_session='.length)) : '';
};
const resolveOwnerId = async (req) => {
  if (process.env.DATA_STORE !== 'postgres' || !isPostgresConfigured()) return null;
  const resolved = await postgresAuthStore.resolveSession(tokenFrom(req));
  return resolved?.user?.id || null;
};

function createOrchestratorRouter({ generateText }) {
  const router = express.Router();
  router.get('/orchestrator/status', (req, res) => res.json({ policy: POLICY, candidateEnabled: process.env.ORCHESTRATOR_CANDIDATE_ENABLED === '1' }));
  router.post('/orchestrator/consultation-report', async (req, res, next) => { try {
    if (process.env.ORCHESTRATOR_CANDIDATE_ENABLED !== '1') return res.status(409).json({ error: '编排候选尚未启用', code: 'ORCHESTRATOR_DISABLED' });
    const request = normalizeRequest(req.body);
    if (!request) return res.status(400).json({ error: '编排任务协议不合法', code: 'INVALID_TASK' });
    const ownerId = await resolveOwnerId(req);
    const startedAt = Date.now();
    let run;
    try {
      run = await executeConsultationPipeline({ request, generateText });
    } catch (error) {
      const status = error?.code === 'budget_rejected' ? 'budget_rejected' : 'failed';
      void persistFailure({ ownerId, request, status, errorCode: error?.code, startedAt }).catch((auditError) => console.warn('编排失败审计未持久化:', auditError.message));
      throw error;
    }
    void persistRun({ run, ownerId, request }).catch((error) => console.warn('编排审计未持久化:', error.message));
    res.json(run);
  } catch (error) {
    if (error?.code === 'budget_rejected') return res.status(422).json({ error: '任务超过成本或输入预算', code: 'BUDGET_REJECTED' });
    next(error);
  } });
  return router;
}

module.exports = { createOrchestratorRouter };
