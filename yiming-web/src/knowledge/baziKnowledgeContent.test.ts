import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { BAZI_KNOWLEDGE_FIXED_SECTION_ORDER } from './baziKnowledgeSchema'

const baziRoot = path.resolve(import.meta.dirname, '../../knowledge/bazi')
const themesRoot = path.join(baziRoot, 'themes')

const expectedThemes = [
  'day-master-strength.md',
  'five-elements-balance.md',
  'hidden-stems-roots.md',
  'ten-gods-basics.md',
  'timing-phase-judgment.md',
  'useful-god-direction.md',
]

const getThemeFiles = () => fs.readdirSync(themesRoot).filter((entry) => entry.endsWith('.md')).sort()

const getThemeContent = (themeFile: string) => fs.readFileSync(path.join(themesRoot, themeFile), 'utf8')

const getFrontmatterBlock = (content: string) => {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)

  return match?.[1] ?? null
}

const parseFrontmatter = (themeFile: string, frontmatter: string) => {
  const parsed = parse(frontmatter)

  expect(parsed, `${themeFile} frontmatter should parse as YAML`).toBeTypeOf('object')
  expect(parsed).not.toBeNull()

  return parsed as Record<string, unknown>
}

const getFrontmatterValue = (themeFile: string, frontmatter: Record<string, unknown>, key: string) => {
  expect(frontmatter, `${themeFile} is missing frontmatter key: ${key}`).toHaveProperty(key)

  return frontmatter[key]
}

const getSectionHeadings = (content: string) =>
  Array.from(content.matchAll(/^#{1,6}\s+(.+)$/gm)).map((match) => match[1].trim())

describe('bazi knowledge content', () => {
  const themeFileCases = expectedThemes.map((themeFile) => [themeFile] as const)

  it('includes the bazi README and six core theme files', () => {
    expect(fs.existsSync(path.join(baziRoot, 'README.md'))).toBe(true)
    expect(getThemeFiles()).toEqual(expectedThemes)
  })

  it.each(themeFileCases)('keeps a delimited metadata frontmatter block in %s', (themeFile) => {
    const frontmatter = getFrontmatterBlock(getThemeContent(themeFile))

    expect(frontmatter).not.toBeNull()
    const metadata = parseFrontmatter(themeFile, frontmatter ?? '')

    expect(getFrontmatterValue(themeFile, metadata, 'title')).toBeTruthy()
    expect(String(metadata.title)).toMatch(/[\u4e00-\u9fff]/)
    expect(getFrontmatterValue(themeFile, metadata, 'slug')).toBeTruthy()
    expect(getFrontmatterValue(themeFile, metadata, 'domain')).toBe('bazi')
    expect(getFrontmatterValue(themeFile, metadata, 'type')).toBe('core-theme')
    expect(getFrontmatterValue(themeFile, metadata, 'status')).toBe('active')
    expect(getFrontmatterValue(themeFile, metadata, 'id')).toBe(`bazi.${metadata.slug}`)
    expect(Array.isArray(metadata.sourceRefs) && metadata.sourceRefs.length > 0).toBe(true)
    expect(typeof metadata.summary === 'string' && metadata.summary.length >= 20).toBe(true)
  })

  it.each(themeFileCases)('keeps the fixed section layout in %s', (themeFile) => {
    const content = getThemeContent(themeFile)
    const sectionHeadings = getSectionHeadings(content)

    expect(sectionHeadings).toEqual([...BAZI_KNOWLEDGE_FIXED_SECTION_ORDER])
  })

  it.each(themeFileCases)('keeps actionable Chinese system guidance in %s', (themeFile) => {
    const content = getThemeContent(themeFile)
    const frontmatter = parseFrontmatter(themeFile, getFrontmatterBlock(content) ?? '')
    const title = String(frontmatter.title)

    for (const heading of [
      'What It Is',
      'Why It Matters',
      'Interpretation Rules',
      'Common Misreadings',
      'Output Guidance',
      'Signals',
    ] as const) {
      const sectionMatch = content.match(new RegExp(`# ${heading}\\n\\n([\\s\\S]*?)(?=\\n# |$)`))
      const min =
        heading === 'Common Misreadings'
          ? 370
          : heading === 'Signals'
            ? 370
            : heading === 'Output Guidance'
              ? 370
              : heading === 'Interpretation Rules'
              ? 390
              : heading === 'Why It Matters'
                ? 370
                : heading === 'What It Is'
                  ? 370
                  : 80
      expect(sectionMatch?.[1]?.trim().length ?? 0, `${themeFile} ${heading}`).toBeGreaterThanOrEqual(min)
      expect(sectionMatch?.[1] ?? '').toMatch(/[\u4e00-\u9fff]/)
      if (
        heading === 'Common Misreadings' ||
        heading === 'Output Guidance' ||
        heading === 'Signals' ||
        heading === 'Interpretation Rules'
      ) {
        expect(sectionMatch?.[1] ?? '', `${themeFile} ${heading} blank-shell note`).toMatch(
          /空壳|仅标点|未检出|实质/,
        )
      }
    }

    expect(content).toContain(`知识依据：${title}`)
    expect(content).not.toMatch(/知识依据：bazi\./)
  })
})
