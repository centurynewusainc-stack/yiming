import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { sha256Text, verifySourceIndependence } from './sourceIndependence.mjs'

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
