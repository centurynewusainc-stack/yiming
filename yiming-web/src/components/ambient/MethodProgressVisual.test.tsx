// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { MethodProgressVisual } from './MethodProgressVisual'

afterEach(cleanup)

describe('MethodProgressVisual', () => {
  it('renders an accessible local visual without video media', () => {
    const { container } = render(
      <MethodProgressVisual method="qimen" label="正在排布九宫" />,
    )

    expect(screen.getByRole('status')).toHaveAccessibleName('正在排布九宫')
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('video, source')).toBeNull()
  })

  it('gives each method a stable visual signature', () => {
    const view = render(<MethodProgressVisual method="bazi" />)
    expect(view.getByRole('status')).toHaveAttribute('data-method', 'bazi')

    view.rerender(<MethodProgressVisual method="liuyao" />)
    expect(view.getByRole('status')).toHaveAttribute('data-method', 'liuyao')
  })
})
