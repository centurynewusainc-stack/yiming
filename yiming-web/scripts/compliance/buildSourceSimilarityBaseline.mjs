import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fingerprintSource } from './sourceSimilarity.mjs'

const upstreamRoot = process.argv[2]
if (!upstreamRoot) throw new Error('Usage: node buildSourceSimilarityBaseline.mjs <upstream-root>')

const files = [
  'src/utils/ganzhiUtils.ts',
  'src/components/common/StreamingMarkdown.tsx',
  'src/utils/animations.ts',
  'src/masters/MasterSelector.tsx',
  'src/styles/modalStyles.ts',
  'src/masters/types.ts',
  'src/masters/index.ts',
  'src/games/lifekline/components/KlineChart.tsx',
  'src/core/settings.ts',
  'src/components/common/index.ts',
  'src/games/zhougong/logic.ts',
  'src/games/qimen/QiMenPage.tsx',
  'src/core/store.ts',
  'src/utils/preload.ts',
  'src/types/index.ts',
  'src/core/types.ts',
]

const entries = []
for (const relativePath of files) {
  const source = await readFile(path.join(upstreamRoot, relativePath), 'utf8')
  entries.push({ path: relativePath, lineHashes: fingerprintSource(source) })
}

const target = new URL('./source-similarity-baseline.json', import.meta.url)
await writeFile(target, `${JSON.stringify({ schemaVersion: 1, threshold: 0.75, files: entries }, null, 2)}\n`)
