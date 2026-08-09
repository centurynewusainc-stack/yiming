const WINDOWS = new Set(['today', '7d', '30d', '90d', 'year']);
const SIGNAL_TYPES = new Set(['opportunity', 'risk', 'observation', 'action']);
const EVIDENCE_KINDS = new Set(['chart', 'knowledge', 'life_object']);
const readText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const readTime = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;

const normalizeEvidence = (value) => {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 8).flatMap((item) => {
    if (!item || typeof item !== 'object' || !EVIDENCE_KINDS.has(item.kind)) return [];
    const ref = readText(item.ref, 180);
    const label = readText(item.label, 240);
    if (!ref || !label) return [];
    const version = readText(item.version, 80);
    return [{ kind: item.kind, ref, label, ...(version ? { version } : {}) }];
  });
};

const normalizeTimeSignal = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const window = WINDOWS.has(body.window) ? body.window : null;
  const signalType = SIGNAL_TYPES.has(body.signalType) ? body.signalType : null;
  const title = readText(body.title, 180);
  const summary = readText(body.summary, 1200);
  const startsAt = readTime(body.startsAt);
  const endsAt = readTime(body.endsAt);
  const policyVersion = readText(body.policyVersion, 80);
  const sourceHash = readText(body.sourceHash, 160);
  const evidence = normalizeEvidence(body.evidence);
  if (!window || !signalType || !title || !summary || !startsAt || !endsAt || endsAt <= startsAt || !policyVersion || !sourceHash || evidence.length === 0) return null;
  return { window, signalType, title, summary, startsAt, endsAt, evidence, policyVersion, sourceHash };
};

module.exports = { normalizeEvidence, normalizeTimeSignal };
