import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAppStore } from '../core/store'
import { getTextAnalysis } from './service'

const fetchMock = vi.fn()

describe('DeepSeek server routing', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    useAppStore.setState((state) => ({
      settings: {
        ...state.settings,
        serverUrl: 'http://localhost:3001/',
      },
    }))
  })

  it('sends standard text analysis to the canonical DeepSeek endpoint', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      provider: 'deepseek',
      model: 'deepseek-v4-flash',
      content: '这是一段足够完整的 DeepSeek 命理解读结果。',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))

    await expect(getTextAnalysis('请分析这份命盘')).resolves.toContain('DeepSeek')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/deepseek/generate',
      expect.objectContaining({ method: 'POST' }),
    )
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(JSON.parse(String(request.body))).toMatchObject({
      prompt: '请分析这份命盘',
      maxTokens: 4096,
    })
    expect(String(request.body)).not.toContain('contents')
  })

  it('rejects a response that identifies a different provider', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      provider: 'gemini',
      model: 'unexpected-model',
      content: '不应被接受的内容',
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-AI-Provider': 'gemini',
      },
    }))

    await expect(getTextAnalysis('请分析这份命盘')).rejects.toThrow('不是 DeepSeek')
  })
})
