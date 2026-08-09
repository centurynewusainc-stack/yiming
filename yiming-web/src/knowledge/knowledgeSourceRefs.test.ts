import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { parseBaziKnowledgeRawFrontmatter } from './baziKnowledgeParser'

const themeRoots = [
  'knowledge/bazi/themes',
  'knowledge/liuyao/themes',
  'knowledge/qimen/themes',
  'knowledge/zhougong/themes',
  'knowledge/palmistry/themes',
]

describe('knowledge sourceRefs', () => {
  it('requires every active theme to declare sourceRefs', () => {
    for (const root of themeRoots) {
      const dir = path.resolve(process.cwd(), root)
      const files = readdirSync(dir).filter((name) => name.endsWith('.md'))
      expect(files.length).toBeGreaterThan(0)

      for (const file of files) {
        const raw = readFileSync(path.join(dir, file), 'utf8')
        const frontmatter = parseBaziKnowledgeRawFrontmatter(raw)
        expect(frontmatter).toBeTruthy()
        expect(Array.isArray((frontmatter as { sourceRefs?: unknown }).sourceRefs)).toBe(true)
        expect(((frontmatter as { sourceRefs: unknown[] }).sourceRefs ?? []).length).toBeGreaterThan(0)
      }
    }
  })
})
