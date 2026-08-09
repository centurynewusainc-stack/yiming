import { describe, expect, it } from 'vitest'

import { buildFallbackReport } from './reportTemplate'

describe('buildFallbackReport yingQi coupling', () => {
  it('aligns timeline to yingQi 7-day window for liuyao', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合跳槽吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        yingQi: {
          method: 'yingqi-hint-v1',
          primaryWindow: '7天',
          reasons: ['用神爻发动，优先观察短期（7天）内动爻第一轮变化是否出现'],
        },
      },
    )

    expect(report.timeline.sevenDays).toContain('用神爻发动')
    expect(report.divinationBasis.coreSignals).toContain('应期窗口：7天')
  })

  it('surfaces useGod as a program core signal for liuyao', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '对方还会回来吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: {
          relation: '应爻',
          yaoPositions: [6],
          note: '关系类问题优先看应爻',
        },
        yingQi: {
          method: 'yingqi-hint-v1',
          primaryWindow: '30天',
          reasons: ['动爻与用神未同发，先看三十天反馈'],
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toEqual([
      '六爻占问',
      '用神：应爻（6爻）',
      '应期窗口：30天',
      '知识依据：应期观察窗口',
    ])
    expect(report.divinationBasis.explanation).toContain('程序用神取应爻')
  })

  it('does not surface blank useGod shells as liuyao program signals', () => {
    for (const useGod of [
      {},
      { relation: '   ', yaoPositions: [6] },
      { relation: '应爻', yaoPositions: [] },
    ]) {
      const report = buildFallbackReport(
        {
          category: 'relationship',
          question: '对方还会回来吗？',
          background: '',
          focusAreas: [],
        },
        'liuyao',
        { useGod },
      )

      expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('用神：'))).toBe(false)
      expect(report.divinationBasis.explanation).not.toContain('程序用神取')
    }
  })

  it('does not surface yingQi when primaryWindow is blank', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合跳槽吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: {
          relation: '官鬼',
          yaoPositions: [3],
        },
        yingQi: {
          method: 'yingqi-hint-v1',
          primaryWindow: '   ',
          reasons: ['不应落盘的空窗'],
        },
      },
    )

    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('应期窗口：'))).toBe(
      false,
    )
    expect(report.divinationBasis.explanation).not.toContain('程序应期线索')
    expect(report.timeline.sevenDays).not.toContain('不应落盘的空窗')
  })

  it('does not surface yingQi when reasons are blank shells', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合跳槽吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: {
          relation: '官鬼',
          yaoPositions: [3],
        },
        yingQi: {
          method: 'yingqi-hint-v1',
          primaryWindow: '7天',
          reasons: ['   ', ''],
        },
      },
    )

    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('应期窗口：'))).toBe(
      false,
    )
    expect(report.divinationBasis.explanation).not.toContain('程序应期线索')
  })

  it('does not surface yingQi when window/reasons are punctuation-only shells', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合跳槽吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: {
          relation: '官鬼',
          yaoPositions: [3],
        },
        yingQi: {
          method: 'yingqi-hint-v1',
          primaryWindow: '—',
          reasons: ['·', '（）'],
        },
      },
    )

    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('应期窗口：'))).toBe(
      false,
    )
    expect(report.divinationBasis.explanation).not.toContain('程序应期线索')
  })

  it('surfaces usefulGod palace for qimen', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合跳槽吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        usefulGod: {
          method: 'qimen-useful-god-v1',
          relationHint: '开门',
          palacePosition: 1,
          direction: '坎',
          note: '事业看开门',
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toContain('用神宫：1宫（坎）')
    expect(report.divinationBasis.explanation).toContain('程序用神宫启发式')
  })

  it('surfaces dream program signals for zhougong', () => {
    const report = buildFallbackReport(
      {
        category: 'dream',
        question: '梦到考试迟到',
        background: '',
        focusAreas: [],
      },
      'zhougong',
      {
        keywords: ['考试', '迟到'],
        categories: [{ id: 'career', name: '事业学业', description: 'x', keywords: ['考试'], color: '#4169E1' }],
        symbolism: ['事业压力提醒'],
        fortune: 'neutral',
      },
    )

    expect(report.divinationBasis.coreSignals).toContain('核心意象：考试、迟到')
    expect(report.divinationBasis.coreSignals).toContain('梦境主题：事业学业')
    expect(report.divinationBasis.coreSignals).toContain('情绪底色：情绪中性')
    expect(report.divinationBasis.explanation).toContain('程序梦象摘要')
    expect(report.divinationBasis.explanation).toContain('禁止恐吓式断语')
    expect(report.summary.conclusion).toMatch(/象征提醒|不是预言/)
    expect(report.summary.conclusion).toContain('多回扣梦境象征与醒后可执行动作')
    expect(report.situation.opportunity).toContain('醒后可执行')
    expect(report.followUpSuggestions[0]).toMatch(/意象|未完成/)
  })

  it('does not surface punctuation-only dream/palmistry shells as program signals', () => {
    const dream = buildFallbackReport(
      {
        category: 'dream',
        question: '空壳梦象',
        background: '',
        focusAreas: [],
      },
      'zhougong',
      {
        keywords: ['—', '·', '（）'],
        categories: [{ id: 'x', name: '—', description: '', keywords: [], color: '#000' }],
        fortune: 'invalid',
      },
    )
    expect(dream.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^核心意象：/),
        expect.stringMatching(/^梦境主题：/),
      ]),
    )

    const palm = buildFallbackReport(
      {
        category: 'fortune',
        question: '空壳掌纹',
        background: '',
        focusAreas: [],
      },
      'palmistry',
      {
        lineSummary: '—',
        lifeLine: '·',
        headLine: '（）',
        heartLine: '   ',
      },
    )
    expect(palm.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^掌纹整体：/),
        expect.stringMatching(/^生命线：/),
        expect.stringMatching(/^智慧线：/),
        expect.stringMatching(/^感情线：/),
      ]),
    )
  })

  it('surfaces palmistry main-line signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近状态怎么调',
        background: '',
        focusAreas: [],
      },
      'palmistry',
      {
        lineSummary: '主线尚稳',
        lifeLine: '承压节奏需观察',
        headLine: '判断易被打断',
        heartLine: '情绪边界需收',
        notes: ['先设边界'],
      },
    )

    expect(report.divinationBasis.coreSignals).toEqual(
      expect.arrayContaining([
        expect.stringContaining('掌纹整体'),
        expect.stringContaining('生命线'),
        expect.stringContaining('智慧线'),
        expect.stringContaining('感情线'),
      ]),
    )
    expect(report.divinationBasis.explanation).toContain('程序主线提醒')
    expect(report.summary.conclusion).toMatch(/节奏提醒|不是医疗诊断/)
    expect(report.summary.conclusion).toContain('先看整体承压与恢复节奏')
  })

  it('does not surface blank palmistry line shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近状态怎么调',
        background: '',
        focusAreas: [],
      },
      'palmistry',
      {
        lineSummary: '   ',
        lifeLine: '',
        headLine: '   ',
        heartLine: '',
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^掌纹整体：/),
        expect.stringMatching(/^生命线：/),
        expect.stringMatching(/^智慧线：/),
        expect.stringMatching(/^感情线：/),
      ]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序主线提醒/)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
  })

  it('does not surface blank zhougong dream shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'dream',
        question: '梦到空白场景',
        background: '',
        focusAreas: [],
      },
      'zhougong',
      {
        keywords: ['', '   '],
        categories: [{ name: '   ' }],
        fortune: 'invalid',
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^核心意象：/),
        expect.stringMatching(/^梦境主题：/),
        expect.stringMatching(/^情绪底色：/),
      ]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序梦象摘要/)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
  })

  it('does not treat fortune-only dream charts as program dream signals', () => {
    const report = buildFallbackReport(
      {
        category: 'dream',
        question: '只有情绪底色的空壳梦',
        background: '',
        focusAreas: [],
      },
      'zhougong',
      {
        keywords: [],
        categories: [],
        fortune: 'neutral',
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^核心意象：/),
        expect.stringMatching(/^梦境主题：/),
        expect.stringMatching(/^情绪底色：/),
      ]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序梦象摘要/)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
    expect(report.summary.conclusion).toMatch(/梦象信号尚不充分/)
    expect(report.summary.conclusion).not.toMatch(/先抓核心意象/)
  })

  it('does not invent palmistry main-line conclusions without line signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '无掌图主线怎么调',
        background: '',
        focusAreas: [],
      },
      'palmistry',
      {
        lineSummary: '',
        lifeLine: '',
        headLine: '',
        heartLine: '',
        notes: ['咨询路径暂无上传掌图'],
      },
    )

    expect(report.summary.conclusion).toMatch(/尚无实质主线信号/)
    expect(report.summary.conclusion).not.toMatch(/把掌纹主线当作节奏提醒/)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
  })

  it('disambiguates fallback conclusions by intake category for liuyao and qimen', () => {
    const wealth = buildFallbackReport(
      {
        category: 'wealth',
        question: '这笔收益适合跟进吗',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: { relation: '妻财', yaoPositions: [4], note: '' },
      },
    )
    expect(wealth.summary.conclusion).toContain('财富规划')
    expect(wealth.summary.conclusion).toContain('妻财')
    expect(wealth.summary.conclusion).toContain('财运资源与收益边界')
    expect(wealth.situation.opportunity).toContain('小仓位')
    expect(wealth.situation.obstacle).toContain('收益预期')
    expect(wealth.actionPlan.immediate[0]).toMatch(/收益|止损|观察窗口/)
    expect(wealth.actionPlan.shortTerm[0]).toMatch(/观察窗口|加仓|收益/)
    expect(wealth.actionPlan.avoid[0]).toMatch(/重仓|短期波动/)
    expect(wealth.riskWarnings.join('')).toMatch(/重仓|手续费/)
    expect(wealth.timeline.sevenDays).toMatch(/止损|观察窗口|小步/)
    expect(wealth.situation.currentState).toMatch(/收益边界|风险核对/)
    expect(wealth.situation.hiddenFactors[0]).toMatch(/手续费|流动性|最坏/)
    expect(wealth.followUpSuggestions[0]).toContain('财富规划')

    const family = buildFallbackReport(
      {
        category: 'family',
        question: '家里沟通怎么推进',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        usefulGod: {
          method: 'qimen-useful-god-v1',
          relationHint: '休门',
          palacePosition: 8,
          direction: '艮',
          note: '家庭看休门',
        },
      },
    )
    expect(family.summary.conclusion).toContain('家庭事务')
    expect(family.summary.conclusion).toContain('休门')
    expect(family.summary.conclusion).toContain('家庭沟通或关系缓和入口')
    expect(family.situation.opportunity).toContain('责任边界')
    expect(family.actionPlan.shortTerm[0]).toMatch(/责任分工|落地/)
    expect(family.actionPlan.avoid[0]).toMatch(/议题|谈崩/)
    expect(family.followUpSuggestions[0]).toContain('家庭事务')
  })

  it('surfaces bazi roots and month twelve-stage as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: {
          label: '偏弱',
          score: -1,
          method: 'heuristic-v1',
          evidence: ['月令克制'],
        },
        tenGods: {
          byPillar: { year: '偏印', month: '劫财', day: '比肩', hour: '食神' },
          summary: ['劫财'],
        },
        dayMasterRoots: {
          dayMaster: '甲',
          rootedPillars: ['month'],
          hasRoot: true,
        },
        twelveStages: {
          dayMaster: '甲',
          byPillar: { year: '沐浴', month: '长生', day: '帝旺', hour: '衰' },
        },
        naYin: {
          byPillar: { year: '海中金', month: '大溪水', day: '沙中金', hour: '沙中土' },
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toEqual(
      expect.arrayContaining([
        '日主：甲（偏弱）',
        '十神：月劫财',
        '通根：通根于月',
        '月令长生：长生',
      ]),
    )
    expect(report.divinationBasis.explanation).toMatch(/程序强弱|程序十神|程序通根|程序月令|程序日柱纳音/)
  })

  it('does not surface blank tenGods shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: {
          label: '偏弱',
          score: -1,
          method: 'heuristic-v1',
          evidence: ['月令克制'],
        },
        tenGods: {
          byPillar: { year: '', month: '   ', day: '', hour: '' },
          summary: [],
        },
        dayMasterRoots: {
          dayMaster: '甲',
          rootedPillars: ['month'],
          hasRoot: true,
        },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^十神：月/)]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序十神/)
    expect(report.situation.currentState).not.toMatch(/月柱十神/)
  })

  it('does not surface blank twelveStages shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: {
          label: '偏弱',
          score: -1,
          method: 'heuristic-v1',
          evidence: ['月令克制'],
        },
        twelveStages: {
          dayMaster: '甲',
          byPillar: { year: '', month: '   ', day: '', hour: '' },
        },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^月令长生：/)]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序月令十二长生/)
  })

  it('does not surface blank dayMaster shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '   ',
        dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^日主：/)]),
    )
    expect(report.divinationBasis.explanation).toContain('程序强弱证据')
  })

  it('does not surface blank dayMasterStrength shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: {
          label: '   ',
          score: 0,
          method: 'heuristic-v1',
          evidence: [''],
        },
        dayMasterRoots: {
          dayMaster: '甲',
          rootedPillars: ['month'],
          hasRoot: true,
        },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^日主强弱：/)]),
    )
    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^日主：甲（/)]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序强弱/)
    expect(report.situation.currentState).not.toMatch(/偏弱|偏强|趋于平衡/)
  })

  it('does not surface blank dayMasterRoots shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
        dayMasterRoots: { hasRoot: false },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^通根：/)]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序通根/)
  })

  it('does not surface blank naYin shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        dayMasterStrength: { label: '偏弱', evidence: ['月令克制'] },
        naYin: { byPillar: { day: '' } },
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^日柱纳音：/)]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序日柱纳音/)
  })

  it('surfaces qimen bureau number as a program signal', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        escapeType: 'yang',
        bureauNumber: 3,
        usefulGod: {
          method: 'qimen-useful-god-v1',
          relationHint: '开门',
          palacePosition: 1,
          direction: '坎',
          note: '事业看开门',
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toContain('局数：阳遁3局')
    expect(report.divinationBasis.explanation).toMatch(/程序用神宫|程序局数/)
  })

  it('does not surface invalid qimen bureau shells as program signals', () => {
    const invalidCases = [
      { escapeType: 'yang', bureauNumber: 0 },
      { escapeType: 'yang', bureauNumber: 10 },
      { escapeType: '', bureauNumber: 3 },
      { escapeType: 'invalid', bureauNumber: 3 },
      { bureauNumber: 3 },
      { escapeType: 'yang' },
    ] as const

    for (const divinationData of invalidCases) {
      const report = buildFallbackReport(
        {
          category: 'career',
          question: '现在适合推进吗？',
          background: '',
          focusAreas: [],
        },
        'qimen',
        divinationData,
      )

      expect(report.divinationBasis.coreSignals).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/^局数：/)]),
      )
      expect(report.divinationBasis.explanation).not.toMatch(/程序局数/)
    }
  })

  it('does not surface blank qimen usefulGod shells as program signals', () => {
    for (const usefulGod of [
      { relationHint: '   ', palacePosition: 1, direction: '坎' },
      { relationHint: '开门', palacePosition: 0, direction: '坎' },
      { relationHint: '开门', palacePosition: 10, direction: '坎' },
    ] as const) {
      const report = buildFallbackReport(
        {
          category: 'career',
          question: '现在适合推进吗？',
          background: '',
          focusAreas: [],
        },
        'qimen',
        {
          dutyDoor: '开门',
          dutyChief: '天辅',
          usefulGod,
        },
      )

      expect(report.divinationBasis.coreSignals).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/^用神宫：/)]),
      )
      expect(report.divinationBasis.explanation).not.toMatch(/程序用神宫/)
    }
  })

  it('does not surface blank qimen duty door/chief or invalid palace shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        dutyDoor: '   ',
        dutyChief: '',
        zhiFuPalace: 0,
        zhiShiPalace: NaN,
        escapeType: 'yang',
        bureauNumber: 3,
      },
    )

    expect(report.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^值使门：/),
        expect.stringMatching(/^值符星：/),
        expect.stringMatching(/^值使落宫：/),
        expect.stringMatching(/^值符落宫：/),
      ]),
    )
    expect(report.divinationBasis.explanation).not.toMatch(/程序值使|程序值符/)
    expect(report.divinationBasis.coreSignals).toContain('局数：阳遁3局')
  })

  it('does not surface fu-yin stem shells without palace anchor as program signals', () => {
    const stemOnlyShell = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        palaces: [{ heavenStem: '庚', earthStem: '庚', isCenter: false }],
        escapeType: 'yang',
        bureauNumber: 3,
      },
    )

    expect(stemOnlyShell.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^伏吟：/)]),
    )
    expect(stemOnlyShell.divinationBasis.explanation).not.toMatch(/程序伏吟/)

    const blankStemShell = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        palaces: [{ name: '巽', heavenStem: '  ', earthStem: '  ', isCenter: false }],
        escapeType: 'yang',
        bureauNumber: 3,
      },
    )

    expect(blankStemShell.divinationBasis.coreSignals).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^伏吟：/)]),
    )
    expect(blankStemShell.divinationBasis.explanation).not.toMatch(/程序伏吟/)
  })

  it('surfaces liuyao sixSpirits and qimen duty door/chief signals', () => {
    const liuyaoReport = buildFallbackReport(
      {
        category: 'relationship',
        question: '对方还会联系吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        worldYao: 3,
        responseYao: 6,
        sixSpirits: ['青龙', '玄武', '白虎', '螣蛇', '勾陈', '朱雀'],
        sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      },
    )
    expect(liuyaoReport.divinationBasis.coreSignals).toEqual(
      expect.arrayContaining(['六亲：世官鬼·应父母', '六神：初爻青龙']),
    )
    expect(liuyaoReport.divinationBasis.explanation).toContain('程序六亲：世爻官鬼、应爻父母')
    expect(liuyaoReport.divinationBasis.explanation).toContain('程序六神初爻为青龙')

    const qimenReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        dutyDoor: '开门',
        dutyChief: '天辅',
        zhiFuPalace: 6,
        zhiShiPalace: 1,
        escapeType: 'yin',
        bureauNumber: 7,
      },
    )
    expect(qimenReport.divinationBasis.coreSignals).toEqual(
      expect.arrayContaining([
        '值使门：开门（1宫）',
        '值符星：天辅（6宫）',
        '局数：阴遁7局',
      ]),
    )
    expect(qimenReport.divinationBasis.explanation).toContain('程序值使门：开门落1宫')
    expect(qimenReport.divinationBasis.explanation).toContain('程序值符星：天辅落6宫')

    const fuYinReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        escapeType: 'yin',
        bureauNumber: 7,
        palaces: [
          { name: '巽', heavenStem: '庚', earthStem: '庚', isCenter: false },
          { name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
        ],
      },
    )
    expect(fuYinReport.divinationBasis.coreSignals).toContain('伏吟：巽天地盘同干')
    expect(fuYinReport.divinationBasis.explanation).toContain('程序伏吟象')

    const fanYinReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        escapeType: 'yang',
        bureauNumber: 3,
        palaces: [
          { position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false },
          { position: 9, name: '离', heavenStem: '甲', earthStem: '庚', isCenter: false },
          { position: 5, name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
        ],
      },
    )
    expect(fanYinReport.divinationBasis.coreSignals).toContain('反吟：坎地盘甲见离天盘')
    expect(fanYinReport.divinationBasis.explanation).toContain('程序反吟象')

    const doorPressureReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合推进吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        dutyDoor: '杜门',
        zhiShiPalace: 8,
        escapeType: 'yang',
        bureauNumber: 3,
        palaces: [
          { position: 8, name: '艮', door: '杜门', heavenStem: '丙', earthStem: '甲', isCenter: false },
          { position: 5, name: '中', door: '中门', heavenStem: '戊', earthStem: '戊', isCenter: true },
        ],
      },
    )
    expect(doorPressureReport.divinationBasis.coreSignals).toContain(
      '门迫：杜门临艮（木克土）',
    )
    expect(doorPressureReport.divinationBasis.explanation).toContain('程序门迫象')

    const starPressureReport = buildFallbackReport(
      {
        category: 'career',
        question: '策略口该怎么换？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        dutyChief: '天英',
        zhiFuPalace: 6,
        escapeType: 'yang',
        bureauNumber: 3,
        palaces: [
          { position: 6, name: '乾', star: '天英', heavenStem: '丙', earthStem: '甲', isCenter: false },
          { position: 5, name: '中', star: '天禽', heavenStem: '戊', earthStem: '戊', isCenter: true },
        ],
      },
    )
    expect(starPressureReport.divinationBasis.coreSignals).toContain(
      '星迫：天英临乾（火克金）',
    )
    expect(starPressureReport.divinationBasis.explanation).toContain('程序星迫象')

    const kongWangReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合验证吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        xunShou: '甲子',
        hour: '甲戌',
        escapeType: 'yang',
        bureauNumber: 3,
        palaces: [
          { position: 1, name: '坎', door: '休门', star: '天蓬', heavenStem: '乙', earthStem: '丙', isCenter: false },
        ],
      },
    )
    expect(kongWangReport.divinationBasis.coreSignals).toContain('空亡：时支戌（甲子旬）')
    expect(kongWangReport.divinationBasis.explanation).toContain('程序空亡象')

    const jiXingReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合换入口吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        escapeType: 'yang',
        bureauNumber: 3,
        // 休门水/天英火 vs 震木：避免门迫星迫抢占格局线索
        palaces: [
          {
            position: 3,
            name: '震',
            door: '休门',
            star: '天英',
            heavenStem: '戊',
            earthStem: '甲',
            isCenter: false,
          },
        ],
      },
    )
    expect(jiXingReport.divinationBasis.coreSignals).toContain('击刑：戊临震')
    expect(jiXingReport.divinationBasis.explanation).toContain('程序击刑象')

    const ruMuReport = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合先稳住吗？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      {
        escapeType: 'yang',
        bureauNumber: 3,
        // 甲入坤；休门/天英避免门迫星迫；甲不在击刑表
        palaces: [
          {
            position: 2,
            name: '坤',
            door: '休门',
            star: '天英',
            heavenStem: '甲',
            earthStem: '丙',
            isCenter: false,
          },
        ],
      },
    )
    expect(ruMuReport.divinationBasis.coreSignals).toContain('入墓：甲临坤')
    expect(ruMuReport.divinationBasis.explanation).toContain('程序入墓象')
  })

  it('surfaces liuyao changed-relation and sixRelations program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '对方还会联系吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: { relation: '应爻', yaoPositions: [6] },
        changedRelations: [{ yaoPosition: 3, originalBranch: '子', changedBranch: '丑', relation: '变爻回头克' }],
        movingRelations: [{ yaoPosition: 3, yaoBranch: '子', dayBranch: '午', relation: '日辰克动爻' }],
        sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      },
    )

    expect(report.divinationBasis.coreSignals).toEqual(
      expect.arrayContaining([
        '用神：应爻（6爻）',
        '变爻：变爻回头克',
        '动爻日辰：日辰克动爻',
        '六亲：初爻父母',
      ]),
    )
    expect(report.divinationBasis.explanation).toMatch(/程序变爻|程序动爻日辰|程序六亲|程序用神/)
  })

  it('does not surface blank sixRelations/sixSpirits shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '六亲六神怎么看？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: { relation: '应爻', yaoPositions: [6] },
        worldYao: 3,
        responseYao: 6,
        sixRelations: ['', '   '],
        sixSpirits: [''],
      },
    )

    expect(report.divinationBasis.coreSignals).not.toContain('六亲：程序已标定')
    expect(report.divinationBasis.coreSignals).not.toContain('六神：程序已标定')
    expect(report.divinationBasis.explanation).not.toMatch(/程序六亲已由日辰推导标定|程序六神已按日干排布/)
  })

  it('does not surface blank changedRelations/movingRelations shells as program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '动变怎么看？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        useGod: { relation: '应爻', yaoPositions: [6] },
        changedRelations: [{}],
        movingRelations: [{ relation: '   ' }],
      },
    )

    expect(report.divinationBasis.coreSignals).not.toContain('变爻：')
    expect(report.divinationBasis.coreSignals).not.toContain('动爻日辰：')
    expect(report.divinationBasis.explanation).not.toMatch(/程序变爻|程序动爻日辰/)
  })

  it('surfaces liuyao world-response 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '互动容易顶牛吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('世应六冲：世子应午')
    expect(report.divinationBasis.explanation).toContain('程序世应六冲')
  })

  it('surfaces liuyao world-response 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '互动容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '未', '申', '戌'],
        sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('世应六害：世子应未')
    expect(report.divinationBasis.explanation).toContain('程序世应六害')
  })

  it('surfaces liuyao world-response 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '互动容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '卯', '申', '戌'],
        sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('世应相刑：世子应卯')
    expect(report.divinationBasis.explanation).toContain('程序世应相刑')
  })

  it('surfaces liuyao kong-wang program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合验证吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayGanZhi: '甲子',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '申', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [6] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('空亡：用神6爻戌（甲子旬）')
    expect(report.divinationBasis.explanation).toContain('程序空亡象')
  })

  it('surfaces liuyao month-po program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合稳住吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        monthBranch: '午',
        // 世寅应辰：避免世应六冲抢占格局线索名额
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月破：用神1爻子逢月午冲')
    expect(report.divinationBasis.explanation).toContain('程序月破象')
  })

  it('surfaces liuyao day-po program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '今天适合稳住吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayBranch: '午',
        // 世寅应辰：避免世应六冲抢占格局线索名额
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日破：用神1爻子逢日午冲')
    expect(report.divinationBasis.explanation).toContain('程序日破象')
  })

  it('surfaces liuyao 化进 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合小步推进吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        // 世寅应辰：避免世应六冲抢占格局线索名额
        worldYao: 2,
        responseYao: 3,
        movingLines: [1],
        yaoBranches: ['亥', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
        changedRelations: [
          { yaoPosition: 1, originalBranch: '亥', changedBranch: '子', relation: '变爻比和' },
        ],
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('化进：用神1爻亥→子')
    expect(report.divinationBasis.explanation).toContain('程序化进象')
  })

  it('surfaces liuyao day-ban-he program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合小范围确认吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayBranch: '申',
        // 世丑应辰：避免世应六冲/日破（寅申冲）抢占格局线索名额
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日半合：用神1爻子逢日申半合')
    expect(report.divinationBasis.explanation).toContain('程序日半合象')
  })

  it('surfaces liuyao month-ban-he program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '这个月适合小范围确认吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        monthBranch: '申',
        // 世丑应辰：避免世应六冲/月破（寅申冲）抢占格局线索名额
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月半合：用神1爻子逢月申半合')
    expect(report.divinationBasis.explanation).toContain('程序月半合象')
  })

  it('surfaces liuyao day-hai program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合先降压对齐吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayBranch: '未',
        // 世寅应辰：避免世应冲合/日破抢占格局线索
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日害：用神1爻子逢日未害')
    expect(report.divinationBasis.explanation).toContain('程序日害象')
  })

  it('surfaces liuyao month-hai program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '这个月适合先降压对齐吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        monthBranch: '未',
        // 世寅应辰：避免世应冲合/月破抢占格局线索
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月害：用神1爻子逢月未害')
    expect(report.divinationBasis.explanation).toContain('程序月害象')
  })

  it('surfaces liuyao day-xing program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合先降压对齐吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayBranch: '子',
        // 世寅应酉：避开冲破害；用神卯日子刑
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日刑：用神1爻卯逢日子刑')
    expect(report.divinationBasis.explanation).toContain('程序日刑象')
  })

  it('surfaces liuyao month-xing program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '这个月适合先降压对齐吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        monthBranch: '子',
        // 世寅应酉：避开冲破害；用神卯月子刑
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月刑：用神1爻卯逢月子刑')
    expect(report.divinationBasis.explanation).toContain('程序月刑象')
  })

  it('surfaces liuyao san-he program signals ahead of ban-he clues', () => {
    const report = buildFallbackReport(
      {
        category: 'relationship',
        question: '现在适合成局式确认吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        dayBranch: '申',
        monthBranch: '辰',
        // 世丑应酉：避开世应冲合害、月害（卯辰害）；半合可并存但三合须先入线索
        worldYao: 2,
        responseYao: 5,
        yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('三合：用神1爻子·日申·月辰成水局')
    expect(report.divinationBasis.explanation).toContain('程序三合象')
  })

  it('surfaces bazi day-month 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '阶段节奏怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '子' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日月六冲：日午月子')
    expect(report.divinationBasis.explanation).toContain('程序日月六冲')
  })

  it('does not surface bazi branch relations from blank pillar shells', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '阶段节奏怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '   ' },
          day: { stem: '戊', branch: '  ' },
          hour: { stem: '庚', branch: '申' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('日月'))).toBe(false)
    expect(report.divinationBasis.explanation).not.toMatch(/程序日月/)
  })

  it('surfaces bazi day-month 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '阶段节奏容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '己', branch: '丑' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日月六害：日午月丑')
    expect(report.divinationBasis.explanation).toContain('程序日月六害')
  })

  it('surfaces bazi day-month 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '阶段节奏容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丁', branch: '卯' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '庚', branch: '申' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日月相刑：日子月卯')
    expect(report.divinationBasis.explanation).toContain('程序日月相刑')
  })

  it('surfaces bazi day-month 半合 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '阶段节奏有半合呼应吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 日申月子半合；年戌时戌避开其他柱支冲合刑害半合抢名额
          year: { stem: '甲', branch: '戌' },
          month: { stem: '甲', branch: '子' },
          day: { stem: '戊', branch: '申' },
          hour: { stem: '甲', branch: '戌' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日月半合：日申月子')
    expect(report.divinationBasis.explanation).toContain('程序日月半合')
  })

  it('surfaces bazi day-hour 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '当日节奏怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 月亥：避开日午月寅半合抢占格局线索名额
          year: { stem: '辛', branch: '酉' },
          month: { stem: '己', branch: '亥' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '子' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日时六冲：日午时子')
    expect(report.divinationBasis.explanation).toContain('程序日时六冲')
  })

  it('surfaces bazi day-hour 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '当日节奏容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 月亥年辰：避开日午月寅半合抢占格局线索名额
          year: { stem: '戊', branch: '辰' },
          month: { stem: '己', branch: '亥' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '己', branch: '丑' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日时六害：日午时丑')
    expect(report.divinationBasis.explanation).toContain('程序日时六害')
  })

  it('surfaces bazi day-hour 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '当日节奏容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '丁', branch: '卯' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('日时相刑：日子时卯')
    expect(report.divinationBasis.explanation).toContain('程序日时相刑')
  })

  it('surfaces bazi day-year 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '长线节奏怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 月亥时酉：避开日午月寅半合、月亥时申六害抢名额
          year: { stem: '甲', branch: '子' },
          month: { stem: '己', branch: '亥' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '辛', branch: '酉' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年日六冲：日午年子')
    expect(report.divinationBasis.explanation).toContain('程序年日六冲')
  })

  it('surfaces bazi day-year 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '长线节奏容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '己', branch: '丑' },
          month: { stem: '己', branch: '亥' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '戊', branch: '辰' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年日六害：日午年丑')
    expect(report.divinationBasis.explanation).toContain('程序年日六害')
  })

  it('surfaces bazi day-year 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '长线节奏容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 时酉：避开日子时申半合抢占格局线索名额
          year: { stem: '丁', branch: '卯' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '辛', branch: '酉' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年日相刑：日子年卯')
    expect(report.divinationBasis.explanation).toContain('程序年日相刑')
  })

  it('surfaces bazi month-hour 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '落地节奏怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 日酉年亥：避开日辰月子半合、年寅时午半合抢名额
          year: { stem: '己', branch: '亥' },
          month: { stem: '丙', branch: '子' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '庚', branch: '午' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月时六冲：月子时午')
    expect(report.divinationBasis.explanation).toContain('程序月时六冲')
  })

  it('surfaces bazi month-hour 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '落地节奏容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '己', branch: '亥' },
          month: { stem: '己', branch: '丑' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '午' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月时六害：月丑时午')
    expect(report.divinationBasis.explanation).toContain('程序月时六害')
  })

  it('surfaces bazi month-hour 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '落地节奏容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 月午时午自刑；日酉避开日寅月午半合抢名额
          year: { stem: '己', branch: '亥' },
          month: { stem: '庚', branch: '午' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '庚', branch: '午' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('月时相刑：月午时午')
    expect(report.divinationBasis.explanation).toContain('程序月时相刑')
  })

  it('surfaces bazi year-month 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与阶段怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 日酉时亥：避开日辰年子半合、年子时申半合抢名额
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '午' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '己', branch: '亥' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年月六冲：年子月午')
    expect(report.divinationBasis.explanation).toContain('程序年月六冲')
  })

  it('surfaces bazi year-month 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与阶段容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '己', branch: '未' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '丙', branch: '寅' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年月六害：年子月未')
    expect(report.divinationBasis.explanation).toContain('程序年月六害')
  })

  it('surfaces bazi year-month 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与阶段容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 年月辰辰自刑；日未避开日子月辰半合抢名额
          year: { stem: '戊', branch: '辰' },
          month: { stem: '戊', branch: '辰' },
          day: { stem: '己', branch: '未' },
          hour: { stem: '丙', branch: '寅' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年月相刑：年辰月辰')
    expect(report.divinationBasis.explanation).toContain('程序年月相刑')
  })

  it('surfaces bazi year-hour 六冲 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与落地怎么调？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '己', branch: '亥' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '庚', branch: '午' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年时六冲：年子时午')
    expect(report.divinationBasis.explanation).toContain('程序年时六冲')
  })

  it('surfaces bazi year-hour 六害 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与落地容易暗耗吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '辛', branch: '酉' },
          hour: { stem: '己', branch: '未' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年时六害：年子时未')
    expect(report.divinationBasis.explanation).toContain('程序年时六害')
  })

  it('surfaces bazi year-hour 相刑 program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '背景与落地容易别扭吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '戊',
        fourPillars: {
          // 年午时午自刑；月酉日亥避开月寅时午半合与日酉月酉自刑抢名额
          year: { stem: '庚', branch: '午' },
          month: { stem: '辛', branch: '酉' },
          day: { stem: '己', branch: '亥' },
          hour: { stem: '庚', branch: '午' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('年时相刑：年午时午')
    expect(report.divinationBasis.explanation).toContain('程序年时相刑')
  })

  it('surfaces bazi kong-wang program signals', () => {
    const report = buildFallbackReport(
      {
        category: 'career',
        question: '现在适合验证吗？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '亥' },
          day: { stem: '甲', branch: '子' },
          // 时酉：避开月亥时申六害、日子时卯相刑抢占格局线索名额
          hour: { stem: '辛', branch: '酉' },
        },
      },
    )
    expect(report.divinationBasis.coreSignals).toContain('空亡：月支亥（甲子旬）')
    expect(report.divinationBasis.explanation).toContain('程序空亡象')
  })

  it('explains bazi skip when birth info is missing', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' },
    )

    expect(report.summary.confidence).toBe('需观察')
    expect(report.summary.conclusion).toContain('八字盘尚未生成')
    expect(report.divinationBasis.coreSignals).toContain('出生信息：待补全')
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
    expect(report.divinationBasis.explanation).toContain('出生信息不完整')
    expect(report.actionPlan.immediate[0]).toContain('出生日期')
  })

  it('does not emit dayMaster or tenGod shells when bazi chart is skipped', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        dayMaster: '甲',
        dayMasterStrength: { label: '偏强', evidence: ['月令得气'] },
        tenGods: {
          byPillar: { year: '比肩', month: '正官', day: '比肩', hour: '偏财' },
          summary: ['正官'],
        },
        dayMasterRoots: {
          dayMaster: '甲',
          hasRoot: true,
          rootedPillars: ['month'],
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toContain('出生信息：待补全')
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('日主'))).toBe(false)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('十神'))).toBe(false)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('通根'))).toBe(false)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(false)
    expect(report.divinationBasis.explanation).not.toMatch(/程序强弱|程序十神|程序通根/)
  })

  it('does not emit branch-relation shells when bazi chart is skipped with stale fourPillars', () => {
    const report = buildFallbackReport(
      {
        category: 'fortune',
        question: '最近整体状态怎么样',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '午' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '庚', branch: '申' },
        },
        twelveStages: {
          dayMaster: '甲',
          byPillar: { year: '沐浴', month: '长生', day: '帝旺', hour: '衰' },
        },
        naYin: {
          byPillar: { year: '海中金', month: '天河水', day: '霹雳火', hour: '石榴木' },
        },
      },
    )

    expect(report.divinationBasis.coreSignals).toContain('出生信息：待补全')
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('六冲'))).toBe(false)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('月令长生'))).toBe(false)
    expect(report.divinationBasis.coreSignals.some((signal) => signal.includes('纳音'))).toBe(false)
    expect(report.divinationBasis.explanation).not.toMatch(/程序日月|程序日时|程序月令|程序日柱纳音/)
  })

  it('does not pad bare liuyao/qimen chart shells with filler or knowledge signals', () => {
    const liuyaoReport = buildFallbackReport(
      {
        category: 'career',
        question: '最近工作节奏很乱，六爻能看出什么？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { question: '最近工作节奏很乱，六爻能看出什么？' },
    )

    expect(liuyaoReport.divinationBasis.coreSignals).toEqual(['六爻占问'])
    expect(liuyaoReport.divinationBasis.coreSignals).not.toContain('问题背景')
    expect(liuyaoReport.divinationBasis.coreSignals).not.toContain('当前时间信息')
    expect(liuyaoReport.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(
      false,
    )

    const qimenReport = buildFallbackReport(
      {
        category: 'fortune',
        question: '当前局势该怎么看？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      { question: '当前局势该怎么看？' },
    )

    expect(qimenReport.divinationBasis.coreSignals).toEqual(['奇门决策'])
    expect(qimenReport.divinationBasis.coreSignals).not.toContain('问题背景')
    expect(qimenReport.divinationBasis.coreSignals.some((signal) => signal.startsWith('知识依据：'))).toBe(
      false,
    )
  })
})
