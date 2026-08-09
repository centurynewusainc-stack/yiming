const crypto = require('crypto');
const { getPool, isPostgresConfigured } = require('../db');

const hash = (value) => crypto.createHash('sha256').update(String(value || '')).digest('hex');
const persistRun = async ({ run, ownerId, request }) => {
  if (!isPostgresConfigured()) return;
  const evidenceRefs = run.evidence.map(({ kind, ref, version, usage }) => ({ kind, ref, version, usage }));
  await getPool().query(
    `INSERT INTO orchestrator_runs
      (id,owner_id,request_hash,task_type,method,policy_version,status,model_id,fallback_model_id,evidence_refs,step_trace,input_tokens,output_tokens,estimated_cost_micros,latency_ms,output_hash,error_code,created_at,completed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16,$17,$18,$19)
     ON CONFLICT (id) DO NOTHING`,
    [run.runId, ownerId, hash(`${request.method}:${request.query}`), request.taskType, request.method, run.policyVersion, run.status, run.usage.modelId || null, run.usage.fallbackModelId || null, JSON.stringify(evidenceRefs), JSON.stringify(run.trace), run.usage.inputTokens ?? null, run.usage.outputTokens ?? null, run.usage.estimatedCostMicros ?? null, run.usage.latencyMs, hash(run.rawOutput), run.errorCode || null, run.startedAt, Date.now()],
  );
  for (const step of run.trace) {
    await getPool().query(
      'INSERT INTO orchestrator_step_events (id,run_id,step,status,evidence_refs,latency_ms,error_code,created_at) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)',
      [`orch_step_${crypto.randomBytes(12).toString('hex')}`, run.runId, step.step, step.status, JSON.stringify(step.evidenceRefs), step.latencyMs, step.errorCode || null, run.startedAt],
    );
  }
};

const persistFailure = async ({ ownerId, request, status, errorCode, startedAt }) => {
  if (!isPostgresConfigured()) return;
  const runId = `orch_${crypto.randomBytes(12).toString('hex')}`;
  const evidenceRefs = request.programEvidence.map((item, index) => ({ kind: 'program', ref: `${request.method}:signal:${index + 1}`, version: 'program-runtime', usage: item }));
  await getPool().query(
    `INSERT INTO orchestrator_runs
      (id,owner_id,request_hash,task_type,method,policy_version,status,evidence_refs,step_trace,latency_ms,error_code,created_at,completed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'[]'::jsonb,$9,$10,$11,$12)`,
    [runId, ownerId, hash(`${request.method}:${request.query}`), request.taskType, request.method, 'destiny-orchestrator-v1', status, JSON.stringify(evidenceRefs), Date.now() - startedAt, String(errorCode || 'orchestrator_failed').slice(0, 80), startedAt, Date.now()],
  );
};

module.exports = { hash, persistFailure, persistRun };
