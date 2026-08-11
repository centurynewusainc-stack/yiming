// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Master } from '../types'
import { MasterSelector } from './MasterSelector'

const advisors: Master[] = [
  { id: 'a', name: '河洛先生', description: '审慎解读', prompt: 'a' },
  { id: 'b', name: '星野顾问', description: '辅助决策', prompt: 'b' },
]

vi.mock('./service', () => ({
  fetchMasters: vi.fn(async () => advisors),
  getDefaultMaster: vi.fn((items: Master[]) => items[0]),
}))

describe('MasterSelector', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('以可访问按钮展示顾问并自动选中默认项', async () => {
    const onMasterChange = vi.fn()
    render(<MasterSelector onMasterChange={onMasterChange} selectedMaster={null} />)
    expect(await screen.findByRole('button', { name: /河洛先生/ })).toBeEnabled()
    await waitFor(() => expect(onMasterChange).toHaveBeenCalledWith(advisors[0]))
  })

  it('点击未选顾问时通知调用方', async () => {
    const onMasterChange = vi.fn()
    render(<MasterSelector onMasterChange={onMasterChange} selectedMaster={advisors[0]} />)
    fireEvent.click(await screen.findByRole('button', { name: /星野顾问/ }))
    expect(onMasterChange).toHaveBeenCalledWith(advisors[1])
  })
})
