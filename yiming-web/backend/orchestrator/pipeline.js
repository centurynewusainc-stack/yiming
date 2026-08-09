const crypto = require('crypto');
const retrievalRollout = require('../../knowledge/evaluations/retrieval-rollout.json');
const { retrieveKnowledge } = require('../services/retrieval/hybridRetriever');
const { queryKnowledgeGraph } = require('../services/knowledgeGraph/queryGraph');
const { POLICY, estimateCostMicros, estimateInputTokens } = require('./protocol');
const { inspectReportOutput } = require('./qualityGate');

const evidenceRef = (kind, ref, version, usage) => ({ kind, ref, ...(version ? { version } : {}), usage });
const errorCode = (error, fallback) => typeof error?.code === 'string' ? error.code.slice(0, 80) : fallback;
const timedStep = async (step, operation) => {
  const started = Date.now();
  try {
    const value = await operation();
    return { value, trace: { step, status: 'completed', latencyMs: Date.now() - started, evidenceRefs: [] } };
  } catch (error) {
    return { value: null, trace: { step, status: 'degraded', latencyMs: Date.now() - started, evidenceRefs: [], errorCode: errorCode(error, `${step}_failed`) } };
  }
};
const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => { const error = new Error('orchestrator_timeout'); error.code = 'timeout'; reject(error); }, ms);
  promise.then((value) => { clearTimeout(timer); resolve(value); }, (error) => { clearTimeout(timer); reject(error); });
});

const buildKnowledgeContext = (retrieval, graph) => {
  const chunks = retrieval?.results?.slice(0, 4).map((item) => `- ${item.title}/${item.section}: ${item.excerpt.slice(0, 700)}`) || [];
  const claims = graph?.claims?.filter((item) => item.reviewStatus === 'reviewed' || item.reviewStatus === 'published').slice(0, 8).map((item) => `- ${item.statement}`) || [];
  if (chunks.length === 0 && claims.length === 0) return '';
  return `\n\n编排器审核证据（只用于解释，不能覆盖程序盘面或用户事实）：\n${[...chunks, ...claims].join('\n')}\n禁止在用户可见内容中输出内部 ID，禁止把知识主张写成确定发生的事件。`;
};

const executeConsultationPipeline = async ({ request, generateText }) => {
  const runId = `orch_${crypto.randomBytes(12).toString('hex')}`;
  const startedAt = Date.now();
  const trace = [];
  const evidence = request.programEvidence.map((item, index) => evidenceRef('program', `${request.method}:signal:${index + 1}`, 'program-runtime', item));
  trace.push({ step: 'calculate', status: request.programEvidence.length ? 'completed' : 'degraded', latencyMs: 0, evidenceRefs: evidence.slice(), ...(request.programEvidence.length ? {} : { errorCode: 'program_evidence_missing' }) });

  const retrievalStep = retrievalRollout.candidateEnabled === true
    ? await timedStep('retrieve', () => retrieveKnowledge({ query: request.query, method: request.method, programSignals: request.programEvidence, limit: 5 }))
    : { value: null, trace: { step: 'retrieve', status: 'skipped', latencyMs: 0, evidenceRefs: [], errorCode: 'candidate_disabled' } };
  if (retrievalStep.value) {
    retrievalStep.trace.evidenceRefs = retrievalStep.value.results.map((item) => evidenceRef('knowledge_chunk', item.chunkId, item.version, 'report-prompt-context'));
    evidence.push(...retrievalStep.trace.evidenceRefs);
  }
  trace.push(retrievalStep.trace);

  const memoryRefs = request.authorizedMemoryRefs.map((item) => evidenceRef('authorized_memory', item.id, undefined, 'user-authorized-context'));
  evidence.push(...memoryRefs);
  trace.push({ step: 'memory', status: memoryRefs.length ? 'completed' : 'skipped', latencyMs: 0, evidenceRefs: memoryRefs });

  const graphStep = await timedStep('graph', () => queryKnowledgeGraph({ terms: [request.method, ...request.programEvidence], domain: request.method, depth: 2, limit: 40 }));
  if (graphStep.value) {
    graphStep.trace.evidenceRefs = graphStep.value.claims.map((item) => evidenceRef('knowledge_graph', item.id, item.version, 'reasoning-evidence'));
    evidence.push(...graphStep.trace.evidenceRefs);
  }
  trace.push(graphStep.trace);

  const prompt = `${request.prompt}${buildKnowledgeContext(retrievalStep.value, graphStep.value)}`;
  const inputTokens = estimateInputTokens(prompt);
  const estimatedPreflight = estimateCostMicros({ inputTokens, outputTokens: POLICY.maxOutputTokens });
  if (prompt.length > POLICY.maxInputChars || estimatedPreflight > POLICY.maxEstimatedCostMicros) {
    const error = new Error('orchestrator_budget_rejected'); error.code = 'budget_rejected'; throw error;
  }

  let generated = null; let quality = { structureValid: false, violations: ['generation_not_run'] }; let fallbackModelId;
  const generationStarted = Date.now();
  for (let attempt = 1; attempt <= POLICY.maxAttempts; attempt += 1) {
    try {
      const attemptPrompt = attempt === 1 ? prompt : `${prompt}\n\n上一次输出未通过 JSON 结构门，请只返回完整合法 JSON，并保留程序事实。`;
      generated = await withTimeout(generateText({ prompt: attemptPrompt, maxOutputTokens: POLICY.maxOutputTokens, useFallbackModel: attempt > 1 }), POLICY.timeoutMs);
      if (attempt > 1) fallbackModelId = generated.modelId;
      quality = inspectReportOutput(generated.text);
      if (quality.structureValid) break;
    } catch (error) {
      if (attempt >= POLICY.maxAttempts) { const wrapped = new Error('generation_failed'); wrapped.code = errorCode(error, 'generation_failed'); throw wrapped; }
    }
  }
  const generationStatus = quality.structureValid ? 'completed' : 'degraded';
  trace.push({ step: 'generate', status: generationStatus, latencyMs: Date.now() - generationStarted, evidenceRefs: evidence.slice(), ...(quality.structureValid ? {} : { errorCode: 'output_structure_invalid' }) });
  trace.push({ step: 'quality', status: quality.structureValid ? 'completed' : 'failed', latencyMs: 0, evidenceRefs: [], ...(quality.structureValid ? {} : { errorCode: quality.violations[0] }) });

  const usage = generated?.usage || {};
  const outputTokens = Number(usage.outputTokens ?? usage.completion_tokens) || undefined;
  const actualInputTokens = Number(usage.inputTokens ?? usage.prompt_tokens) || inputTokens;
  return {
    runId, status: trace.some((item) => item.status === 'degraded' || item.status === 'failed') ? 'degraded' : 'completed', policyVersion: POLICY.version,
    rawOutput: generated?.text || '', evidence, trace, quality,
    usage: { modelId: generated?.modelId || '', ...(fallbackModelId ? { fallbackModelId } : {}), inputTokens: actualInputTokens, ...(outputTokens ? { outputTokens } : {}), estimatedCostMicros: estimateCostMicros({ inputTokens: actualInputTokens, outputTokens: outputTokens || 0 }), latencyMs: Date.now() - startedAt },
    startedAt,
  };
};

module.exports = { buildKnowledgeContext, executeConsultationPipeline };
