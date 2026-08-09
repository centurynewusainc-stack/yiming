const crypto = require('crypto');
const { getPool, isPostgresConfigured } = require('../db');

const counters = new Map();
const startedAt = Date.now();
const bump = (key) => counters.set(key, (counters.get(key) || 0) + 1);
const safeRoute = (req) => String(req.route?.path || req.path || 'unknown').slice(0, 240);

const requestObservability = (req, res, next) => {
  const start = Date.now();
  const incoming = req.get('X-Request-Id');
  req.requestId = typeof incoming === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(incoming)
    ? incoming
    : crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  res.on('finish', () => {
    const statusClass = `${Math.floor(res.statusCode / 100)}xx`;
    bump(`http.${statusClass}`);
    bump(`method.${req.method}`);
    const record = {
      event: 'http_request', requestId: req.requestId, method: req.method,
      route: safeRoute(req), status: res.statusCode, latencyMs: Date.now() - start,
      timestamp: Date.now(),
    };
    process.stdout.write(`${JSON.stringify(record)}\n`);
  });
  next();
};

const recordIncident = async (error, req) => {
  bump('errors.total');
  const errorCode = String(error?.code || error?.response?.data?.error?.code || 'INTERNAL_ERROR').slice(0, 100);
  const route = safeRoute(req);
  const fingerprint = crypto.createHash('sha256').update(`${errorCode}:${req.method}:${route}`).digest('hex');
  if (!isPostgresConfigured()) return;
  const now = Date.now();
  await getPool().query(`INSERT INTO operational_incidents (id,severity,status,error_code,request_id,route,fingerprint,first_seen_at,last_seen_at) VALUES ($1,'s2','open',$2,$3,$4,$5,$6,$6) ON CONFLICT (fingerprint) WHERE status IN ('open','investigating') DO UPDATE SET occurrence_count=operational_incidents.occurrence_count+1,last_seen_at=EXCLUDED.last_seen_at,request_id=EXCLUDED.request_id`, [`incident_${crypto.randomBytes(12).toString('hex')}`, errorCode, req.requestId || null, route, fingerprint, now]);
};

const runtimeSnapshot = () => ({
  startedAt,
  uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
  counters: Object.fromEntries(counters),
  memory: { rssBytes: process.memoryUsage().rss, heapUsedBytes: process.memoryUsage().heapUsed },
});

module.exports = { recordIncident, requestObservability, runtimeSnapshot };
