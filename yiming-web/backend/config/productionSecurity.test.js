import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { isAllowedOrigin, parseAllowedOrigins, validateProductionSecurity } = require('./productionSecurity')

describe('production security configuration', () => {
  it('rejects non-PostgreSQL, wildcard, HTTP and untrusted proxy production settings', () => {
    expect(validateProductionSecurity({
      NODE_ENV: 'production',
      DATA_STORE: 'json',
      DATABASE_URL: '',
      ALLOWED_ORIGINS: 'http://*.example.com',
      TRUST_PROXY: '0',
    })).toEqual(expect.arrayContaining([
      expect.stringContaining('DATA_STORE'),
      expect.stringContaining('DATABASE_URL'),
      expect.stringContaining('wildcards'),
      expect.stringContaining('https'),
      expect.stringContaining('TRUST_PROXY'),
    ]))
  })

  it('accepts an explicit HTTPS origin and PostgreSQL production store', () => {
    expect(validateProductionSecurity({
      NODE_ENV: 'production',
      DATA_STORE: 'postgres',
      DATABASE_URL: 'postgres://user:secret@db.internal/yiming',
      ALLOWED_ORIGINS: 'https://yiming.example.com',
      TRUST_PROXY: '1',
    })).toEqual([])
  })

  it('anchors escaped development globs and keeps production exact', () => {
    const origins = parseAllowedOrigins('http://192.168.1.*, https://app.example.com')
    expect(isAllowedOrigin('http://192.168.1.22', origins, 'test')).toBe(true)
    expect(isAllowedOrigin('http://192x168x1x22.evil.test', origins, 'test')).toBe(false)
    expect(isAllowedOrigin('https://app.example.com.evil.test', origins, 'production')).toBe(false)
  })
})
