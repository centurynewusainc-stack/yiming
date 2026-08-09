'use strict';

const parseAllowedOrigins = (value = '') => value
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const globToRegExp = (pattern) => new RegExp(`^${pattern
  .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
  .replace(/\*/g, '.*')}$`);

const isAllowedOrigin = (origin, allowedOrigins, nodeEnv = process.env.NODE_ENV) => {
  if (!origin) return true;
  if (nodeEnv === 'development') return true;
  return allowedOrigins.some((allowed) => (
    allowed.includes('*') ? globToRegExp(allowed).test(origin) : allowed === origin
  ));
};

const validateProductionSecurity = (env = process.env) => {
  if (env.NODE_ENV !== 'production') return [];

  const errors = [];
  const origins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  if (env.DATA_STORE !== 'postgres') errors.push('DATA_STORE must be postgres in production');
  if (!(env.DATABASE_URL || '').trim()) errors.push('DATABASE_URL is required in production');
  if (origins.length === 0) errors.push('ALLOWED_ORIGINS is required in production');
  if (origins.some((origin) => origin.includes('*'))) errors.push('ALLOWED_ORIGINS must not contain wildcards in production');
  if (origins.some((origin) => !origin.startsWith('https://'))) errors.push('ALLOWED_ORIGINS must use https in production');
  if (env.TRUST_PROXY !== '1') errors.push('TRUST_PROXY must be 1 in production');
  return errors;
};

const assertProductionSecurity = (env = process.env) => {
  const errors = validateProductionSecurity(env);
  if (errors.length > 0) throw new Error(`Production configuration rejected:\n- ${errors.join('\n- ')}`);
};

module.exports = {
  assertProductionSecurity,
  isAllowedOrigin,
  parseAllowedOrigins,
  validateProductionSecurity,
};
