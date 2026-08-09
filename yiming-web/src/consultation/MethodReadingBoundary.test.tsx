// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MethodReadingBoundary } from './MethodReadingBoundary'
import {
  BAZI_READING_BOUNDARY_BODY,
  LIUYAO_READING_BOUNDARY_BODY,
  PALMISTRY_READING_BOUNDARY_BODY,
  QIMEN_READING_BOUNDARY_BODY,
  readingBoundaryPromptHint,
  ZHOUGONG_READING_BOUNDARY_BODY,
} from './methodReadingBoundaryCopy'

describe('MethodReadingBoundary', () => {
  it('renders reading boundaries for all five methods', () => {
    const { rerender } = render(<MethodReadingBoundary method="zhougong" />)
    expect(screen.getByText('解梦阅读边界')).toBeInTheDocument()
    expect(screen.getByText(ZHOUGONG_READING_BOUNDARY_BODY)).toBeInTheDocument()

    rerender(<MethodReadingBoundary method="palmistry" />)
    expect(screen.getByText('手相阅读边界')).toBeInTheDocument()
    expect(screen.getByText(PALMISTRY_READING_BOUNDARY_BODY)).toBeInTheDocument()

    rerender(<MethodReadingBoundary method="liuyao" />)
    expect(screen.getByText('六爻阅读边界')).toBeInTheDocument()
    expect(screen.getByText(LIUYAO_READING_BOUNDARY_BODY)).toBeInTheDocument()

    rerender(<MethodReadingBoundary method="qimen" />)
    expect(screen.getByText('奇门阅读边界')).toBeInTheDocument()
    expect(screen.getByText(QIMEN_READING_BOUNDARY_BODY)).toBeInTheDocument()

    rerender(<MethodReadingBoundary method="bazi" />)
    expect(screen.getByText('八字阅读边界')).toBeInTheDocument()
    expect(screen.getByText(BAZI_READING_BOUNDARY_BODY)).toBeInTheDocument()
  })

  it('keeps public share shell copy in sync with reading boundary bodies', () => {
    const shell = readFileSync(
      path.resolve(process.cwd(), 'backend/modules/shareSnapshots.js'),
      'utf8',
    )
    expect(shell).toContain(ZHOUGONG_READING_BOUNDARY_BODY)
    expect(shell).toContain(PALMISTRY_READING_BOUNDARY_BODY)
    expect(shell).toContain(LIUYAO_READING_BOUNDARY_BODY)
    expect(shell).toContain(QIMEN_READING_BOUNDARY_BODY)
    expect(shell).toContain(BAZI_READING_BOUNDARY_BODY)
  })

  it('exports readingBoundaryPromptHint aligned with UI bodies', () => {
    expect(readingBoundaryPromptHint('liuyao')).toContain(LIUYAO_READING_BOUNDARY_BODY)
    expect(readingBoundaryPromptHint('qimen')).toContain(QIMEN_READING_BOUNDARY_BODY)
    expect(readingBoundaryPromptHint('bazi')).toContain(BAZI_READING_BOUNDARY_BODY)
    expect(readingBoundaryPromptHint('zhougong')).toContain(ZHOUGONG_READING_BOUNDARY_BODY)
    expect(readingBoundaryPromptHint('palmistry')).toContain(PALMISTRY_READING_BOUNDARY_BODY)
  })
})
