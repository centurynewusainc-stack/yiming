// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import MethodGlyph, { type MethodGlyphMethod } from './MethodGlyph'

const ALL_METHODS: MethodGlyphMethod[] = ['liuyao', 'qimen', 'bazi', 'zhougong', 'palmistry', 'lifekline']

describe('MethodGlyph 术法符号', () => {
  afterEach(() => {
    cleanup()
  })

  it('六法符号都能渲染为 aria-hidden SVG 且互不相同的图形', () => {
    const signatures = new Set<string>()

    for (const method of ALL_METHODS) {
      const { container, unmount } = render(<MethodGlyph method={method} size={34} />)
      const svg = container.querySelector('svg[aria-hidden="true"]')

      expect(svg).toBeInTheDocument()
      expect(svg).toHaveAttribute('width', '34')
      signatures.add(svg?.innerHTML ?? '')
      unmount()
    }

    expect(signatures.size).toBe(ALL_METHODS.length)
  })

  it('六爻符号包含断爻（两组分段线）', () => {
    const { container } = render(<MethodGlyph method="liuyao" />)

    // 六爻线：4 条整线 + 2 组断爻（每组 2 段）
    expect(container.querySelectorAll('line').length).toBe(8)
    expect(container.querySelectorAll('g').length).toBe(2)
  })

  it('奇门符号是九宫格（外框 + 四分隔线）', () => {
    const { container } = render(<MethodGlyph method="qimen" />)

    expect(container.querySelector('rect')).toBeInTheDocument()
    expect(container.querySelectorAll('line').length).toBe(4)
  })
})
