import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readmes = [
  path.resolve(projectRoot, '..', 'README.md'),
  path.resolve(projectRoot, 'README.md'),
]

const stripFencedCode = (value) => value.replace(/```[\s\S]*?```/g, '')

const collectTargets = (markdown) => {
  const source = stripFencedCode(markdown)
  const targets = []
  const markdownLink = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g
  const htmlLink = /<(?:a|img)\b[^>]*?\b(?:href|src)=["']([^"']+)["'][^>]*>/gi

  for (const match of source.matchAll(markdownLink)) targets.push(match[1])
  for (const match of source.matchAll(htmlLink)) targets.push(match[1])
  return targets
}

const isExternalOrAnchor = (target) =>
  /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(target)

const resolveLocalTarget = (readmePath, target) => {
  const withoutFragment = target.split('#', 1)[0].split('?', 1)[0]
  return path.resolve(path.dirname(readmePath), decodeURIComponent(withoutFragment))
}

const errors = []

for (const readmePath of readmes) {
  if (!fs.existsSync(readmePath)) {
    errors.push(`missing README: ${readmePath}`)
    continue
  }

  const markdown = fs.readFileSync(readmePath, 'utf8')
  const hero = markdown.split('\n').slice(0, 60).join('\n')
  if (!hero.includes('v0.1 技术预览版')) {
    errors.push(`${readmePath}: hero must disclose v0.1 技术预览版`)
  }
  if (/(?:正式上线|生产就绪|production[- ]ready)/i.test(hero)) {
    errors.push(`${readmePath}: preview hero contains a production-release claim`)
  }

  for (const target of collectTargets(markdown)) {
    if (!target || isExternalOrAnchor(target)) continue
    const resolved = resolveLocalTarget(readmePath, target)
    if (!fs.existsSync(resolved)) {
      errors.push(`${readmePath}: missing local target ${target}`)
    }
  }
}

if (errors.length) {
  console.error('README verification failed:')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(`README verification passed for ${readmes.length} files.`)
