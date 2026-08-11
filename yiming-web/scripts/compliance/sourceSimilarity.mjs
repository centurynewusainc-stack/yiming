import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const digest = (value) => createHash('sha256').update(value).digest('hex')

const normalizeLine = (line) => line
  .replace(/\/\/.*$/u, '')
  .replace(/\/\*.*?\*\//gu, '')
  .replace(/\s+/gu, '')
  .trim()

export const fingerprintSource = (source) => Array.from(new Set(
  source
    .split(/\r?\n/u)
    .map(normalizeLine)
    .filter((line) => line.length >= 18 && !/^[{}()[\],;]+$/u.test(line))
    .map(digest),
)).sort()

const scoreFingerprint = (currentHashes, upstreamHashes) => {
  if (currentHashes.length === 0 || upstreamHashes.length === 0) return 0
  const upstream = new Set(upstreamHashes)
  const matches = currentHashes.reduce((total, hash) => total + Number(upstream.has(hash)), 0)
  return matches / currentHashes.length
}

export async function verifySourceSimilarity({ repoRoot, manifest }) {
  const threshold = manifest.threshold ?? 0.75
  const violations = []
  for (const entry of manifest.files ?? []) {
    let source
    try {
      source = await readFile(path.join(repoRoot, entry.path), 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') continue
      throw error
    }
    const score = scoreFingerprint(fingerprintSource(source), entry.lineHashes)
    if (score >= threshold) {
      violations.push({ kind: 'high-similarity', path: entry.path, score })
    }
  }
  return { violations }
}

const runCli = async () => {
  const scriptPath = fileURLToPath(import.meta.url)
  const directory = path.dirname(scriptPath)
  const repoRoot = path.resolve(directory, '..', '..')
  const manifest = JSON.parse(await readFile(path.join(directory, 'source-similarity-baseline.json'), 'utf8'))
  const { violations } = await verifySourceSimilarity({ repoRoot, manifest })
  if (violations.length === 0) {
    process.stdout.write('Source similarity check passed.\n')
    return
  }
  process.stderr.write(`High-similarity source files: ${violations.length}\n`)
  for (const item of violations) process.stderr.write(`- ${item.path}: ${(item.score * 100).toFixed(1)}%\n`)
  if (process.argv.includes('--check')) process.exitCode = 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runCli()
}
