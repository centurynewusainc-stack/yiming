import { createHash } from 'node:crypto'
import { access, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const EXCLUDED_DIRECTORIES = new Set([
  '.git',
  '.worktrees',
  'coverage',
  'dist',
  'node_modules',
])

const CANDIDATE_EXTENSIONS = new Set([
  '.cjs',
  '.css',
  '.html',
  '.js',
  '.json',
  '.jsx',
  '.mjs',
  '.mp4',
  '.png',
  '.svg',
  '.ts',
  '.tsx',
])

const exists = async (targetPath) => {
  try {
    await access(targetPath)
    return true
  } catch {
    return false
  }
}

const listCandidateFiles = async (directory, repoRoot = directory) => {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && EXCLUDED_DIRECTORIES.has(entry.name)) continue
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await listCandidateFiles(absolutePath, repoRoot))
      continue
    }
    if (!entry.isFile() || !CANDIDATE_EXTENSIONS.has(path.extname(entry.name))) continue
    files.push(path.relative(repoRoot, absolutePath).split(path.sep).join('/'))
  }
  return files
}

export const sha256Text = (value) => createHash('sha256').update(value).digest('hex')

export const sha256File = async (filePath) => sha256Text(await readFile(filePath))

export async function verifySourceIndependence({ repoRoot, manifest }) {
  const violations = []

  for (const relativePath of manifest.forbiddenPaths ?? []) {
    if (await exists(path.join(repoRoot, relativePath))) {
      violations.push({ kind: 'forbidden-path', path: relativePath })
    }
  }

  const blockedHashes = new Set((manifest.forbiddenSha256 ?? []).map((item) => item.sha256))
  if (blockedHashes.size > 0) {
    for (const relativePath of await listCandidateFiles(repoRoot)) {
      const digest = await sha256File(path.join(repoRoot, relativePath))
      if (blockedHashes.has(digest)) {
        violations.push({ kind: 'forbidden-hash', path: relativePath, sha256: digest })
      }
    }
  }

  violations.sort((left, right) => left.path.localeCompare(right.path))
  return { violations }
}

const runCli = async () => {
  const scriptPath = fileURLToPath(import.meta.url)
  const repoRoot = path.resolve(path.dirname(scriptPath), '..', '..')
  const manifest = JSON.parse(await readFile(path.join(path.dirname(scriptPath), 'source-baseline.json'), 'utf8'))
  const { violations } = await verifySourceIndependence({ repoRoot, manifest })

  if (violations.length === 0) {
    process.stdout.write('Source independence check passed.\n')
    return
  }

  process.stderr.write(`Source independence violations: ${violations.length}\n`)
  for (const violation of violations) {
    process.stderr.write(`- ${violation.kind}: ${violation.path}\n`)
  }
  if (process.argv.includes('--check')) process.exitCode = 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runCli()
}
