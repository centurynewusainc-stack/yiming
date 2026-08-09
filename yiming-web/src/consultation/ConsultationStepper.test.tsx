// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ConsultationStepper from './ConsultationStepper'

describe('ConsultationStepper 拾级步进', () => {
  afterEach(() => {
    cleanup()
  })

  it('渲染问事→择法→报告→追问四级', () => {
    render(<ConsultationStepper current="intake" />)

    const list = screen.getByRole('list', { name: '咨询流程' })
    expect(list).toBeInTheDocument()
    for (const label of ['问事', '择法', '报告', '追问']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('当前步带 aria-current=step，已过步打勾', () => {
    render(<ConsultationStepper current="report" />)

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items[2]).toHaveAttribute('aria-current', 'step')
    expect(items[0]).not.toHaveAttribute('aria-current')
    expect(items[1]).not.toHaveAttribute('aria-current')
    expect(items[3]).not.toHaveAttribute('aria-current')
  })

  it('拾级错位：越靠后的步骤抬升越高', () => {
    render(<ConsultationStepper current="chat" />)

    const items = screen.getAllByRole('listitem')
    const margins = items.map((item) => (item as HTMLElement).style.marginTop)
    expect(margins).toEqual(['15px', '10px', '5px', '0px'])
  })
})
