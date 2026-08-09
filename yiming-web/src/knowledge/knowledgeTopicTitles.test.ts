import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  isBlankProgramSignalShell,
  sanitizeBasisSignal,
  sanitizeBasisSignals,
  sanitizeConsultationSummary,
  stripKnowledgeBasisText,
} = require('../../backend/modules/knowledgeTopicTitles.js')

describe('knowledgeTopicTitles', () => {
  it('rewrites known knowledge slugs and drops unknown ones', () => {
    expect(sanitizeBasisSignal('知识依据：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(sanitizeBasisSignal('知识依据：应期观察窗口')).toBe('知识框架：应期观察窗口')
    expect(sanitizeBasisSignal('知识依据：unknown.topic')).toBeNull()
    expect(sanitizeBasisSignal('用神：应爻')).toBe('用神：应爻')
    expect(sanitizeBasisSignal('知识框架：—')).toBeNull()
    expect(sanitizeBasisSignal('知识依据：—')).toBeNull()
    expect(sanitizeBasisSignal('知识框架：···')).toBeNull()
    expect(sanitizeBasisSignal('知识依据：（）')).toBeNull()
  })

  it('dedupes rewritten framework labels', () => {
    expect(
      sanitizeBasisSignals([
        '知识依据：liuyao.yingqi-window',
        '知识依据：应期观察窗口',
        '用神：应爻',
        '知识框架：—',
      ]),
    ).toEqual(['知识框架：应期观察窗口', '用神：应爻'])
  })

  it('strips knowledge basis snippets from prose', () => {
    expect(stripKnowledgeBasisText('先看反馈。知识依据：liuyao.yingqi-window 再观察。')).toBe(
      '先看反馈。再观察。',
    )
  })

  it('drops blank program signal shells from cloud/share basisSignals', () => {
    expect(isBlankProgramSignalShell('伏吟：')).toBe(true)
    expect(isBlankProgramSignalShell('世应六冲：   ')).toBe(true)
    expect(isBlankProgramSignalShell('核心意象：')).toBe(true)
    expect(isBlankProgramSignalShell('生命线：  ')).toBe(true)
    expect(isBlankProgramSignalShell('用神：（）')).toBe(true)
    expect(isBlankProgramSignalShell('六亲：·')).toBe(true)
    expect(isBlankProgramSignalShell('值使门：—')).toBe(true)
    expect(isBlankProgramSignalShell('伏吟：巽天地盘同干')).toBe(false)
    expect(isBlankProgramSignalShell('用神：妻财（3爻）')).toBe(false)
    expect(sanitizeBasisSignal('伏吟：')).toBeNull()
    expect(sanitizeBasisSignal('门迫：')).toBeNull()
    expect(sanitizeBasisSignal('用神：（）')).toBeNull()
    expect(sanitizeBasisSignal('知识框架：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(sanitizeBasisSignal('知识框架：unknown.topic')).toBeNull()
    expect(
      sanitizeBasisSignals(
        ['伏吟：', '世应六冲：', '核心意象：', '用神：（）', '六亲：·', '用神：应爻', '六爻占问'],
        3,
      ),
    ).toEqual(['用神：应爻', '六爻占问'])
  })

  it('strips mid-prose blank summary embeds without eating following sentence text', () => {
    expect(sanitizeConsultationSummary('当前仍有牵连。知识框架：— 建议先观察。')).toBe(
      '当前仍有牵连。建议先观察。',
    )
    expect(sanitizeConsultationSummary('先看反馈。程序线索：—。再行动。')).toBe('先看反馈。再行动。')
    expect(sanitizeConsultationSummary('结论。程序线索：用神：—。继续。')).toBe('结论。继续。')
    expect(sanitizeConsultationSummary('结论。议题行动：—。继续观察。')).toBe('结论。继续观察。')
    expect(sanitizeConsultationSummary('结论 程序线索：用神：应爻 议题行动：先观察')).toContain(
      '程序线索：用神：应爻',
    )
  })
})
