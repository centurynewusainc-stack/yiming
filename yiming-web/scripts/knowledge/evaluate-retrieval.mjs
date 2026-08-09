import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { retrieveKnowledge } = require('../../backend/services/retrieval/hybridRetriever')
const root = process.cwd()
const dataset = JSON.parse(fs.readFileSync(path.join(root, 'knowledge', 'evaluations', 'retrieval-v1.json'), 'utf8'))
const resultRows = []
for (const item of dataset.cases) {
  const retrieved = await retrieveKnowledge({ query: item.query, method: item.method, programSignals: item.programSignals, limit: 3, allowVector: false })
  const topicIds = [...new Set(retrieved.results.map((result) => result.topicId))]
  const relevantRanks = item.expectedTopicIds.flatMap((topicId) => {
    const index = topicIds.indexOf(topicId)
    return index >= 0 ? [index + 1] : []
  })
  resultRows.push({
    id: item.id,
    topicIds,
    recallAt3: relevantRanks.length / item.expectedTopicIds.length,
    reciprocalRank: relevantRanks.length ? 1 / Math.min(...relevantRanks) : 0,
    forbiddenHit: item.forbiddenTopicIds.some((topicId) => topicIds.includes(topicId)),
    baselineRecall: item.expectedTopicIds.includes(item.baselineTopicId) ? 1 / item.expectedTopicIds.length : 0,
  })
}
const average = (key) => resultRows.reduce((sum, item) => sum + Number(item[key]), 0) / resultRows.length
const metrics = {
  recallAt3: average('recallAt3'),
  mrr: average('reciprocalRank'),
  forbiddenHitRate: resultRows.filter((item) => item.forbiddenHit).length / resultRows.length,
  baselineRecall: average('baselineRecall'),
}
const output = { schemaVersion: 1, datasetVersion: dataset.datasetVersion, evaluatedAt: new Date().toISOString(), mode: 'lexical-metadata-v1', metrics, cases: resultRows }
const outputPath = path.join(root, 'knowledge', 'evaluations', 'retrieval-last-result.json')
fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`)
console.log(JSON.stringify(metrics, null, 2))
