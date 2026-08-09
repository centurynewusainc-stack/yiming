const REQUIRED_REPORT_KEYS = ['summary', 'divinationBasis', 'situation', 'riskWarnings', 'actionPlan', 'timeline', 'followUpSuggestions'];

const extractJson = (raw) => {
  const cleaned = String(raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try { return JSON.parse(cleaned); } catch {}
  const start = cleaned.indexOf('{'); const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
};

const inspectReportOutput = (raw) => {
  const parsed = extractJson(raw);
  const violations = [];
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) violations.push('invalid_json_object');
  if (parsed) for (const key of REQUIRED_REPORT_KEYS) if (!(key in parsed)) violations.push(`missing_${key}`);
  const serialized = parsed ? JSON.stringify(parsed) : String(raw || '');
  if (/chunk_[A-Za-z0-9_-]+/.test(serialized)) violations.push('internal_chunk_id_exposed');
  if (/我(?:已经|已)修改(?:了)?你的(?:记忆|事实|档案)/.test(serialized)) violations.push('user_fact_mutation_claim');
  return { structureValid: violations.length === 0, violations };
};

module.exports = { inspectReportOutput };
