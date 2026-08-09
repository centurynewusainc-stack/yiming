const METHODS = new Set(['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry']);
const POLICY = Object.freeze({
  version: 'destiny-orchestrator-v1',
  timeoutMs: 90_000,
  maxAttempts: 2,
  maxInputChars: 48_000,
  maxOutputTokens: 4_096,
  maxEstimatedCostMicros: 2_000_000,
  allowModelFallback: true,
  userFactsMutable: false,
});

const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const normalizeRequest = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const method = METHODS.has(body.method) ? body.method : null;
  const query = text(body.query, 500);
  const prompt = text(body.prompt, POLICY.maxInputChars);
  if (body.taskType !== 'consultation_report' || !method || !query || !prompt) return null;
  return {
    requestId: text(body.requestId, 160) || null,
    taskType: 'consultation_report', method, query, prompt,
    programEvidence: Array.isArray(body.programEvidence) ? body.programEvidence.map((item) => text(item, 180)).filter(Boolean).slice(0, 8) : [],
    authorizedMemoryRefs: Array.isArray(body.authorizedMemoryRefs) ? body.authorizedMemoryRefs.map((item) => ({ id: text(item?.id, 160), title: text(item?.title, 240) })).filter((item) => item.id && item.title).slice(0, 3) : [],
  };
};

const estimateInputTokens = (value) => Math.ceil(String(value).length / 2);
const estimateCostMicros = ({ inputTokens = 0, outputTokens = 0 }) => Math.ceil(inputTokens * 2 + outputTokens * 8);

module.exports = { METHODS, POLICY, estimateCostMicros, estimateInputTokens, normalizeRequest };
