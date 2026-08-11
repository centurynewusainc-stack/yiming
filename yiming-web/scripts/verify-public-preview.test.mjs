import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { verifyPreviewDirectory } from './verify-public-preview.mjs'

const makeFixture = async (content) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'yiming-preview-'))
  await mkdir(path.join(root, 'assets'), { recursive: true })
  await writeFile(path.join(root, 'index.html'), '<script src="/assets/index.js"></script>')
  await writeFile(path.join(root, 'assets', 'index.js'), content)
  return root
}

const cleanContract = [
  '历史人物案例 · 只读技术预览',
  'https://github.com/centurynewusainc-stack/yiming/issues/new/choose',
  '首页 命盘解读 流年分析 职业顾问 情感咨询 命运咨询',
].join(' ')

test('rejects secret and database credential patterns', async () => {
  for (const forbidden of ['DEEPSEEK_API_KEY=secret', 'DATABASE_URL=postgres://db', 'sk-1234567890abcdef']) {
    const root = await makeFixture(`${cleanContract} ${forbidden}`)
    await assert.rejects(() => verifyPreviewDirectory(root), /DEEPSEEK_API_KEY|DATABASE_URL|sk-/i)
    await rm(root, { recursive: true, force: true })
  }
})

test('rejects an ordinary full-route entry module', async () => {
  const root = await makeFixture(`${cleanContract} components/layout/MainContent`)
  await assert.rejects(() => verifyPreviewDirectory(root), /MainContent/)
  await rm(root, { recursive: true, force: true })
})

test('accepts a clean six-route preview fixture', async () => {
  const root = await makeFixture(cleanContract)
  await assert.doesNotReject(() => verifyPreviewDirectory(root))
  await rm(root, { recursive: true, force: true })
})
