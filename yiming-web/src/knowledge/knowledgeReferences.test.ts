import { describe, expect, it } from 'vitest'
import { buildKnowledgeReferences } from './knowledgeReferences'

describe('knowledge references', () => {
  it('keeps an internal topic version while exposing a readable title and reason', () => {
    expect(buildKnowledgeReferences(['bazi.ten-gods-basics'], '程序盘面信号匹配该主题')).toEqual([
      expect.objectContaining({ topicId: 'bazi.ten-gods-basics', title: '十神基础角色', matchReason: '程序盘面信号匹配该主题' }),
    ])
  })
})
