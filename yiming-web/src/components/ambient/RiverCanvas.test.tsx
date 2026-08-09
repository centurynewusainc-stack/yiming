// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RiverCanvas from './RiverCanvas'

const stubMatchMedia = (reduceMotion: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' ? reduceMotion : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

describe('RiverCanvas 长河流光', () => {
  afterEach(() => {
    cleanup()
    // @ts-expect-error 清理测试桩
    delete window.matchMedia
  })

  it('正常渲染透明背景画布（jsdom 无 2d 上下文也不抛错）', () => {
    stubMatchMedia(false)
    const { container } = render(<RiverCanvas />)

    const canvas = container.querySelector('canvas')
    expect(canvas).toBeInTheDocument()
    expect(canvas).toHaveAttribute('aria-hidden', 'true')
    expect(canvas?.style.background).toBe('transparent')
  })

  it('prefers-reduced-motion：不渲染 canvas，由外层渐变兜底', () => {
    stubMatchMedia(true)
    const { container } = render(<RiverCanvas />)

    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })
})
