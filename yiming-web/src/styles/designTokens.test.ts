import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  dawnGradient,
  lanColors,
  nightVoyageGradient,
  serifFontFamily,
  voidColors,
  xiColors,
} from './designTokens'

const indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8')
const tailwindConfig = fs.readFileSync(path.join(process.cwd(), 'tailwind.config.cjs'), 'utf8')
const indexCss = fs.readFileSync(path.join(process.cwd(), 'src', 'index.css'), 'utf8')

describe('「长河 · 拾级」设计 tokens 同源', () => {
  it('本地 tailwind config 包含全部 void/lan/xi 色值', () => {
    for (const [scale, value] of Object.entries(voidColors)) {
      expect(tailwindConfig).toContain(`${scale}: '${value}'`)
    }
    for (const [scale, value] of Object.entries(lanColors)) {
      expect(tailwindConfig).toContain(`${scale}: '${value}'`)
    }
    for (const [scale, value] of Object.entries(xiColors)) {
      expect(tailwindConfig).toContain(`${scale}: '${value}'`)
    }
  })

  it('index.css :root 声明同名 CSS 变量', () => {
    for (const [scale, value] of Object.entries(voidColors)) {
      expect(indexCss).toContain(`--void-${scale}: ${value}`)
    }
    for (const [scale, value] of Object.entries(lanColors)) {
      expect(indexCss).toContain(`--lan-${scale}: ${value}`)
    }
    for (const [scale, value] of Object.entries(xiColors)) {
      expect(indexCss).toContain(`--xi-${scale}: ${value}`)
    }
  })

  it('宋体字族与签名渐变三处同源', () => {
    expect(indexHtml).toContain('Noto+Serif+SC')
    expect(tailwindConfig).toContain('Noto Serif SC')
    expect(indexCss).toContain('--font-serif: "Noto Serif SC"')
    expect(serifFontFamily).toContain('Noto Serif SC')

    expect(indexCss).toContain(`--gradient-night-voyage: ${nightVoyageGradient}`)
    expect(indexCss).toContain(`--gradient-dawn: ${dawnGradient}`)
    expect(nightVoyageGradient).toContain(lanColors[900])
    expect(dawnGradient).toContain(xiColors[500])
    expect(dawnGradient).toContain(xiColors[600])
  })

  it('后端分享壳内联样式与 tokens 同源（玄基底 / 夜航渐变 / 夜澜 meta / 曦金 hook）', () => {
    const shareShell = fs.readFileSync(
      path.join(process.cwd(), 'backend', 'modules', 'shareSnapshots.js'),
      'utf8',
    )

    expect(shareShell).toContain(`background: #${voidColors[950].slice(1)}`)
    expect(shareShell).toContain(`radial-gradient(1200px 600px at 70% -10%, ${lanColors[900]} 0%, ${voidColors[950]} 60%)`)
    expect(shareShell).toContain(`color: ${lanColors[300]}`)
    expect(shareShell).toContain(`color: ${xiColors[400]}`)
    expect(shareShell).toContain("'Songti SC', 'STSong', serif")
  })
})
