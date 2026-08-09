// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import StreamingMarkdown from './StreamingMarkdown'

describe('StreamingMarkdown', () => {
  afterEach(() => {
    cleanup()
  })

  it('strips knowledge basis slugs from rendered analysis content', async () => {
    render(
      <StreamingMarkdown content="程序用神取应爻。知识依据：liuyao.yingqi-window 再看反馈。" />,
    )

    expect(await screen.findByText(/程序用神取应爻/)).toBeInTheDocument()
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument()
  })

  it('hides punctuation-only analysis shells', async () => {
    const { container } = render(<StreamingMarkdown content="—" />)
    await screen.findByText((_, element) => element?.classList.contains('streaming-markdown') === true)
    expect(container.querySelector('.streaming-markdown')?.textContent?.replace(/\s/g, '')).toBe('')
  })
})
