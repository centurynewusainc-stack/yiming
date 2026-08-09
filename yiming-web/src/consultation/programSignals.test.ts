import { describe, expect, it } from 'vitest'

import {
  firstKnowledgeFrameworkHint,
  filterChartProgramSignals,
  filterProgramSignals,
  firstProgramHint,
  formatMemoryProgramHintLine,
  isBlankProgramSignalShell,
  isKnowledgeBasisSignal,
  isProgramSignal,
  keepsProgramExplanation,
  preferProgramSignals,
  resolveMemoryProgramHint,
  sanitizeBasisSignal,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
  displayChartSignals,
  displayChartSignalLabel,
  stripKnowledgeBasisText,
  toKnowledgeFrameworkLabel,
} from './programSignals'

describe('programSignals', () => {
  it('recognizes program markers and filters mixed lists', () => {
    expect(isProgramSignal('程序用神取妻财')).toBe(true)
    expect(isProgramSignal('伏吟：值使门落宫')).toBe(true)
    expect(isProgramSignal('泛泛空话')).toBe(false)
    expect(
      filterProgramSignals(['程序通根：年月', '随便一句', '情绪底色：偏紧', '无关']),
    ).toEqual(['程序通根：年月', '情绪底色：偏紧'])
    expect(firstProgramHint(['空话', '应期窗口：7天', '用神：妻财'])).toBe('应期窗口：7天')
    expect(firstProgramHint(['空话'])).toBeUndefined()
  })

  it('rewrites knowledge basis to Chinese framework labels for users', () => {
    expect(isKnowledgeBasisSignal('知识依据：liuyao.yingqi-window')).toBe(true)
    expect(
      filterChartProgramSignals(['知识依据：liuyao.yingqi-window', '用神：妻财', '应期窗口：7天']),
    ).toEqual(['用神：妻财', '应期窗口：7天'])
    expect(firstProgramHint(['知识依据：liuyao.yingqi-window', '用神：妻财'])).toBe('用神：妻财')
    expect(firstProgramHint(['知识依据：liuyao.yingqi-window'])).toBeUndefined()
    expect(firstKnowledgeFrameworkHint(['知识依据：liuyao.yingqi-window'])).toBe(
      '知识框架：应期观察窗口',
    )
    expect(firstKnowledgeFrameworkHint(['知识框架：应期观察窗口'])).toBe('知识框架：应期观察窗口')
    expect(resolveMemoryProgramHint(['知识依据：liuyao.yingqi-window'])).toBe(
      '知识框架：应期观察窗口',
    )
    expect(resolveMemoryProgramHint(['知识依据：liuyao.yingqi-window', '用神：应爻'])).toBe(
      '用神：应爻',
    )
    expect(formatMemoryProgramHintLine('知识依据：liuyao.yingqi-window')).toBe(
      '知识框架：应期观察窗口',
    )
    expect(formatMemoryProgramHintLine('知识框架：应期观察窗口')).toBe('知识框架：应期观察窗口')
    expect(formatMemoryProgramHintLine('用神：应爻')).toBe('程序线索：用神：应爻')
    expect(formatMemoryProgramHintLine('核心意象：')).toBeNull()
    expect(formatMemoryProgramHintLine('生命线：   ')).toBeNull()
    expect(formatMemoryProgramHintLine('—')).toBeNull()
    expect(formatMemoryProgramHintLine('···')).toBeNull()
    expect(toKnowledgeFrameworkLabel('知识依据：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(toKnowledgeFrameworkLabel('知识依据：—')).toBeNull()
    expect(toKnowledgeFrameworkLabel('知识依据：···')).toBeNull()
    expect(firstKnowledgeFrameworkHint(['知识框架：—', '知识依据：（）'])).toBeUndefined()
    expect(firstKnowledgeFrameworkHint(['知识框架：—', '知识框架：应期观察窗口'])).toBe(
      '知识框架：应期观察窗口',
    )
    expect(resolveMemoryProgramHint(['知识框架：—'])).toBeUndefined()
    expect(formatMemoryProgramHintLine('知识框架：—')).toBeNull()
    expect(formatMemoryProgramHintLine('知识依据：—')).toBeNull()
    expect(sanitizeBasisSignal('知识框架：—')).toBeNull()
    expect(sanitizeBasisSignal('知识依据：—')).toBeNull()
    expect(sanitizeBasisSignals(['知识框架：—', '用神：应爻', '知识依据：···'], 5)).toEqual([
      '用神：应爻',
    ])
    expect(preferProgramSignals(['空话', '用神：妻财', '应期窗口：7天', '其他'])).toEqual([
      '用神：妻财',
      '应期窗口：7天',
      '空话',
      '其他',
    ])
    expect(
      preferProgramSignals(['知识依据：bazi.ten-gods-basics', '日主：甲', '空话']),
    ).toEqual(['日主：甲', '知识框架：十神基础角色', '空话'])
  })

  it('strips knowledge basis snippets from explanation text', () => {
    expect(
      stripKnowledgeBasisText('程序用神取应爻。知识依据：liuyao.yingqi-window 再看反馈。'),
    ).toBe('程序用神取应爻。再看反馈。')
    expect(sanitizeDisplayProse('先看反馈。知识依据：liuyao.yingqi-window')).toBe('先看反馈。')
    expect(sanitizeDisplayProse('—')).toBe('')
    expect(sanitizeDisplayProse('···')).toBe('')
    expect(sanitizeDisplayProse('   ')).toBe('')
  })

  it('detects program explanation snippets worth keeping in free report', () => {
    expect(keepsProgramExplanation('前文…程序用神取妻财…')).toBe(true)
    expect(keepsProgramExplanation('程序值使门：开门落1宫')).toBe(true)
    expect(keepsProgramExplanation('程序值符星：九天落8宫')).toBe(true)
    expect(keepsProgramExplanation('没有程序线索的空话')).toBe(false)
  })

  it('treats blank dream/palmistry program labels as empty shells', () => {
    expect(isBlankProgramSignalShell('核心意象：')).toBe(true)
    expect(isBlankProgramSignalShell('梦境主题：   ')).toBe(true)
    expect(isBlankProgramSignalShell('生命线：')).toBe(true)
    expect(isBlankProgramSignalShell('掌纹整体：  ')).toBe(true)
    expect(isBlankProgramSignalShell('用神：（）')).toBe(true)
    expect(isBlankProgramSignalShell('六亲：·')).toBe(true)
    expect(isBlankProgramSignalShell('值使门：—')).toBe(true)
    expect(isBlankProgramSignalShell('核心意象：考试、迟到')).toBe(false)
    expect(isBlankProgramSignalShell('生命线：承压节奏需观察')).toBe(false)
    expect(isBlankProgramSignalShell('程序用神取应爻')).toBe(false)
    expect(isBlankProgramSignalShell('用神：妻财（3爻）')).toBe(false)
    expect(firstProgramHint(['核心意象：', '梦境主题：   ', '情绪底色：'])).toBeUndefined()
    expect(
      filterChartProgramSignals(['核心意象：', '生命线：   ', '核心意象：考试']),
    ).toEqual(['核心意象：考试'])
    expect(
      preferProgramSignals(['核心意象：', '梦境主题：   ', '重复追逐', '情绪底色：']),
    ).toEqual(['重复追逐'])
  })

  it('sanitizes basisSignals for list/sync projection like backend', () => {
    expect(sanitizeBasisSignal('伏吟：')).toBeNull()
    expect(sanitizeBasisSignal('知识依据：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(sanitizeBasisSignal('知识框架：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(sanitizeBasisSignal('知识框架：unknown.topic')).toBeNull()
    expect(sanitizeBasisSignal('用神：应爻')).toBe('用神：应爻')
    expect(sanitizeBasisSignal('用神：—')).toBeNull()
    expect(sanitizeBasisSignal('值使门：·')).toBeNull()
    expect(sanitizeBasisSignal('————')).toBeNull()
    expect(sanitizeBasisSignal('····')).toBeNull()
    expect(
      sanitizeBasisSignals(['伏吟：', '世应六冲：', '核心意象：', '用神：应爻', '六爻占问'], 3),
    ).toEqual(['用神：应爻', '六爻占问'])
    expect(
      sanitizeBasisSignals([
        '知识依据：liuyao.yingqi-window',
        '知识依据：应期观察窗口',
        '用神：应爻',
      ]),
    ).toEqual(['知识框架：应期观察窗口', '用神：应爻'])
    expect(
      preferProgramSignals(['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻']),
    ).toEqual(['用神：应爻', '知识框架：应期观察窗口'])
  })

  it('displayChartSignals sanitizes then prefers program signals for page evidence', () => {
    expect(
      displayChartSignals(['伏吟：', '知识框架：liuyao.yingqi-window', '用神：应爻', '核心意象：']),
    ).toEqual(['用神：应爻', '知识框架：应期观察窗口'])
    expect(displayChartSignalLabel('伏吟：')).toBeNull()
    expect(displayChartSignalLabel('知识框架：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
    expect(displayChartSignalLabel('知识依据：liuyao.yingqi-window')).toBe('知识框架：应期观察窗口')
  })
})
