import { describe, expect, it } from 'vitest'

import {
  buildMethodMisreadingWarning,
  formatKnowledgeBasisSignal,
  resolveKnowledgeTopicTitle,
} from './knowledgeTopicLabel'

describe('knowledgeTopicLabel', () => {
  it('resolves Chinese titles for topic ids', () => {
    expect(resolveKnowledgeTopicTitle('liuyao.yingqi-window')).toBe('应期观察窗口')
    expect(formatKnowledgeBasisSignal('liuyao.yingqi-window')).toBe('知识依据：应期观察窗口')
  })

  it('builds a misreading warning for liuyao charts', () => {
    const warning = buildMethodMisreadingWarning('liuyao', {
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
    })
    expect(warning).toMatch(/^避免误判：/)
    expect(warning).not.toContain('liuyao.')
  })
})
