import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { hasSubstantialChartText } from '../games/shared/chartString'
import { isBlankProgramSignalShell, PROGRAM_SIGNAL_MARKERS, sanitizeDisplayProse } from '../consultation/programSignals'

const require = createRequire(import.meta.url)
const {
  KNOWLEDGE_TOPIC_TITLES,
  PROGRAM_SIGNAL_MARKERS: backendProgramSignalMarkers,
  hasSubstantialChartText: backendHasSubstantialChartText,
  isBlankProgramSignalShell: backendIsBlankProgramSignalShell,
  sanitizeDisplayProse: backendSanitizeDisplayProse,
} = require('../../backend/modules/knowledgeTopicTitles.js')

const domains = ['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry'] as const

describe('backend knowledgeTopicTitles', () => {
  it('covers every active theme id/title from knowledge/*/themes', () => {
    const fromDisk: Record<string, string> = {}

    for (const domain of domains) {
      const dir = path.resolve(process.cwd(), `knowledge/${domain}/themes`)
      for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
        const raw = readFileSync(path.join(dir, file), 'utf8')
        const id = raw.match(/^id:\s*(.+)$/m)?.[1]?.trim()
        const title = raw.match(/^title:\s*(.+)$/m)?.[1]?.trim()
        expect(id, `${domain}/${file} missing id`).toBeTruthy()
        expect(title, `${domain}/${file} missing title`).toBeTruthy()
        fromDisk[id!] = title!
      }
    }

    expect(KNOWLEDGE_TOPIC_TITLES).toEqual(fromDisk)
  })

  it('keeps blank-shell gates in sync with frontend chartString/programSignals', () => {
    expect([...backendProgramSignalMarkers]).toEqual([...PROGRAM_SIGNAL_MARKERS])
    for (const sample of ['', '   ', '—', '·', '（）', '甲', '考试', '杜门']) {
      expect(backendHasSubstantialChartText(sample)).toBe(hasSubstantialChartText(sample))
    }
    for (const signal of [
      '伏吟：',
      '门迫：—',
      '用神：（）',
      '六亲：·',
      '伏吟：巽天地盘同干',
      '用神：妻财（3爻）',
      '程序用神取应爻',
    ]) {
      expect(backendIsBlankProgramSignalShell(signal)).toBe(isBlankProgramSignalShell(signal))
    }
    for (const prose of [
      '',
      '—',
      '···',
      '先看反馈。',
      '先看反馈。知识依据：liuyao.yingqi-window',
    ]) {
      expect(backendSanitizeDisplayProse(prose)).toBe(sanitizeDisplayProse(prose))
    }
  })
})
