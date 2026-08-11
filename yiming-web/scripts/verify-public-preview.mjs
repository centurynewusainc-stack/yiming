import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const TEXT_EXTENSIONS = new Set(['.css', '.html', '.js', '.json', '.map', '.txt', '.webmanifest', '.xml'])
const REQUIRED_MARKERS = [
  '历史人物案例 · 只读技术预览',
  'https://github.com/centurynewusainc-stack/yiming/issues/new/choose',
  '首页',
  '命盘解读',
  '流年分析',
  '职业顾问',
  '情感咨询',
  '命运咨询',
]
const FORBIDDEN_PATTERNS = [
  { label: 'DEEPSEEK_API_KEY', pattern: /DEEPSEEK_API_KEY/i },
  { label: 'DATABASE_URL', pattern: /DATABASE_URL/i },
  { label: 'sk-[a-z0-9]+', pattern: /\bsk-[a-z0-9_-]{12,}\b/i },
  { label: 'database connection string', pattern: /\b(?:postgres|postgresql):\/\//i },
  { label: 'MainContent', pattern: /components\/layout\/MainContent(?![A-Za-z])/ },
]

const collectTextFiles = async (root) => {
  const files = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name)
    if (entry.isDirectory()) files.push(...await collectTextFiles(target))
    else if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name))) files.push(target)
  }
  return files
}

export const verifyPreviewDirectory = async (rootDirectory) => {
  const root = path.resolve(rootDirectory)
  const rootStat = await stat(root).catch(() => null)
  if (!rootStat?.isDirectory()) throw new Error(`预览目录不存在：${root}`)

  const files = await collectTextFiles(root)
  if (!files.length) throw new Error('预览目录没有可验证的文本构建产物')
  const contents = await Promise.all(files.map(async (file) => ({ file, text: await readFile(file, 'utf8') })))
  const joined = contents.map(({ text }) => text).join('\n')

  for (const { label, pattern } of FORBIDDEN_PATTERNS) {
    const match = contents.find(({ text }) => pattern.test(text))
    if (match) throw new Error(`公开预览包含禁止内容 ${label}：${path.relative(root, match.file)}`)
  }

  const missing = REQUIRED_MARKERS.filter((marker) => !joined.includes(marker))
  if (missing.length) throw new Error(`公开预览缺少契约标记：${missing.join('、')}`)

  return { root, filesChecked: files.length, markersChecked: REQUIRED_MARKERS.length }
}

const isDirectRun = process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isDirectRun) {
  const result = await verifyPreviewDirectory(process.argv[2] || 'dist')
  console.log(`公开预览验证通过：${result.filesChecked} 个文件，${result.markersChecked} 个契约标记。`)
}
