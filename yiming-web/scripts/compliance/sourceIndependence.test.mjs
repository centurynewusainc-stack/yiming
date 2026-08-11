import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { sha256Text, verifySourceIndependence } from './sourceIndependence.mjs'
import { fingerprintSource, verifySourceSimilarity } from './sourceSimilarity.mjs'

test('reports restored forbidden paths and upstream-identical hashes', async () => {
  const repoRoot = await mkdtemp(path.join(tmpdir(), 'yiming-compliance-'))
  await mkdir(path.join(repoRoot, 'public'), { recursive: true })
  await writeFile(path.join(repoRoot, 'public', 'old.mp4'), 'old-video')
  await writeFile(path.join(repoRoot, 'active.ts'), 'same-source')

  const result = await verifySourceIndependence({
    repoRoot,
    manifest: {
      forbiddenPaths: ['public/old.mp4'],
      forbiddenSha256: [{ path: 'upstream.ts', sha256: sha256Text('same-source') }],
    },
  })

  assert.deepEqual(
    result.violations.map((item) => item.kind).sort(),
    ['forbidden-hash', 'forbidden-path'],
  )
})

test('accepts independently implemented files', async () => {
  const repoRoot = await mkdtemp(path.join(tmpdir(), 'yiming-compliance-'))
  await writeFile(path.join(repoRoot, 'active.ts'), 'independent implementation')

  const result = await verifySourceIndependence({
    repoRoot,
    manifest: {
      forbiddenPaths: [],
      forbiddenSha256: [{ path: 'upstream.ts', sha256: sha256Text('same-source') }],
    },
  })

  assert.equal(result.violations.length, 0)
})

test('ignores dependency and generated-output directories', async () => {
  const repoRoot = await mkdtemp(path.join(tmpdir(), 'yiming-compliance-'))
  await mkdir(path.join(repoRoot, 'node_modules', 'example'), { recursive: true })
  await mkdir(path.join(repoRoot, 'dist'), { recursive: true })
  await writeFile(path.join(repoRoot, 'node_modules', 'example', 'same.ts'), 'same-source')
  await writeFile(path.join(repoRoot, 'dist', 'same.js'), 'same-source')

  const result = await verifySourceIndependence({
    repoRoot,
    manifest: {
      forbiddenPaths: [],
      forbiddenSha256: [{ path: 'upstream.ts', sha256: sha256Text('same-source') }],
    },
  })

  assert.equal(result.violations.length, 0)
})

test('reports files whose substantial source lines still mirror the audited upstream', async () => {
  const repoRoot = await mkdtemp(path.join(tmpdir(), 'yiming-similarity-'))
  await mkdir(path.join(repoRoot, 'src'), { recursive: true })
  const upstream = [
    'export function resolveValue(input: number) {',
    '  const normalized = Math.max(0, input)',
    '  return normalized * 2',
    '}',
  ].join('\n')
  await writeFile(path.join(repoRoot, 'src', 'value.ts'), upstream.replace('input', 'inputValue'))

  const result = await verifySourceSimilarity({
    repoRoot,
    manifest: {
      threshold: 0.6,
      files: [{ path: 'src/value.ts', lineHashes: fingerprintSource(upstream) }],
    },
  })

  assert.equal(result.violations.length, 1)
  assert.equal(result.violations[0].kind, 'high-similarity')
})

test('accepts a behavior-compatible implementation with an independent structure', async () => {
  const repoRoot = await mkdtemp(path.join(tmpdir(), 'yiming-similarity-'))
  await mkdir(path.join(repoRoot, 'src'), { recursive: true })
  await writeFile(
    path.join(repoRoot, 'src', 'value.ts'),
    'const floor = (value: number) => value < 0 ? 0 : value\nexport const resolveValue = (value: number) => floor(value) + floor(value)',
  )

  const result = await verifySourceSimilarity({
    repoRoot,
    manifest: {
      threshold: 0.6,
      files: [{
        path: 'src/value.ts',
        lineHashes: fingerprintSource('export function resolveValue(input: number) {\nconst normalized = Math.max(0, input)\nreturn normalized * 2\n}'),
      }],
    },
  })

  assert.equal(result.violations.length, 0)
})
