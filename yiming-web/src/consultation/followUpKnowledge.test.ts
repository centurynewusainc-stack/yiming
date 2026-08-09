import { describe, expect, it } from 'vitest'

import { buildFollowUpKnowledgeHint } from './followUpKnowledge'

describe('buildFollowUpKnowledgeHint', () => {
  it('returns a liuyao topic hint for charts with useGod/yingQi', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      useGod: { relation: '应爻', yaoPositions: [6] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（应期观察窗口）')
    expect(hint).not.toMatch(/知识提示（liuyao\./)
    expect(hint).toContain('避免误判')
    expect(hint.length).toBeGreaterThan(20)
  })

  it('ignores empty yingQi objects and prefers world-response when useGod exists', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      useGod: { relation: '应爻', yaoPositions: [6] },
      yingQi: {},
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).not.toContain('知识提示（应期观察窗口）')
  })

  it('prefers moving-day topic when only moving lines are present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      movingLines: [3],
      movingRelations: [{ from: 3, to: 'world', relation: '生' }],
    })

    expect(hint).toContain('知识提示（动变与日月生克）')
  })

  it('does not prefer moving-day topic when changedRelations shells are empty', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 3,
      responseYao: 6,
      changedRelations: [{}],
      movingRelations: [{}],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).not.toContain('知识提示（动变与日月生克）')
  })

  it('prefers world-response topic when world-response 六冲 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/六冲/)
  })

  it('prefers world-response topic with 六合 bullet when world-response 六合 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 1,
      responseYao: 2,
      yaoBranches: ['子', '丑', '辰', '午', '申', '戌'],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/六合/)
  })

  it('prefers world-response topic with month-po bullet when month-po is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      monthBranch: '午',
      worldYao: 3,
      responseYao: 6,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/月破/)
  })

  it('prefers world-response topic with 六害 bullet when world-response 六害 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '未', '申', '戌'],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/六害/)
  })

  it('prefers world-response topic with 相刑 bullet when world-response 相刑 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '卯', '申', '戌'],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/相刑/)
  })

  it('prefers world-response topic with day-po bullet when day-po is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayBranch: '午',
      // 世丑应辰：避免日半合（寅午）抢占追问要点
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '丑', '辰', '午', '申', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/日破/)
  })

  it('prefers world-response topic with 化进 bullet when 化进 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['亥', '寅', '辰', '午', '申', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      movingLines: [1],
      changedRelations: [
        { yaoPosition: 1, originalBranch: '亥', changedBranch: '子', relation: '变爻比和' },
      ],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/化进/)
  })

  it('prefers world-response topic with 化退 bullet when 化退 is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      movingLines: [1],
      changedRelations: [
        { yaoPosition: 1, originalBranch: '子', changedBranch: '亥', relation: '变爻比和' },
      ],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/化退/)
  })

  it('prefers world-response topic with 日半合 bullet when day-ban-he is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayBranch: '申',
      // 世丑应辰：避免日破（寅申冲）
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/日半合|半合/)
  })

  it('prefers world-response topic with 月半合 bullet when month-ban-he is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      monthBranch: '申',
      // 世丑应辰：避免月破（寅申冲）
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/月半合/)
  })

  it('prefers world-response topic with 空亡 bullet when use-god kong-wang is present', () => {
    // 甲子日旬空戌亥；用神6爻戌空亡。世子应午避开冲合刑害半合抢占
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayGanZhi: '甲子',
      worldYao: 1,
      responseYao: 4,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      useGod: { relation: '妻财', yaoPositions: [6] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/空亡/)
  })

  it('prefers world-response topic with 日害 bullet when day-hai is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayBranch: '未',
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/日害/)
  })

  it('prefers world-response topic with 月害 bullet when month-hai is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      monthBranch: '未',
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/月害/)
  })

  it('prefers world-response topic with 日刑 bullet when day-xing is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayBranch: '子',
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/日刑/)
  })

  it('prefers world-response topic with 月刑 bullet when month-xing is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      monthBranch: '子',
      worldYao: 2,
      responseYao: 3,
      yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/月刑/)
  })

  it('prefers world-response topic with 三合 bullet when san-he is present', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      dayBranch: '申',
      monthBranch: '辰',
      // 世丑应酉：避免月害（卯辰）与世应六害（丑午）抢占追问要点；半合可并存，追问须优先三合
      worldYao: 2,
      responseYao: 5,
      yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
      useGod: { relation: '妻财', yaoPositions: [1] },
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神发动'] },
      movingLines: [6],
    })

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toMatch(/三合/)
    expect(hint).not.toMatch(/半合/)
  })

  it('prefers qimen useful-god topic when usefulGod is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      usefulGod: { relationHint: '求测者', palacePosition: 1, direction: '东北', note: '试探' },
      palaces: [{ position: 1 }],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（值符值使与用神宫）')
    expect(hint).toMatch(/类别门象|事业\/综合→开门|财运→生门/)
  })

  it('prefers qimen palace-fly topic when fuYin heaven/earth stems match', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      usefulGod: { relationHint: '开门', palacePosition: 1, direction: '坎', note: '试探' },
      palaces: [
        { name: '巽', heavenStem: '庚', earthStem: '庚', isCenter: false },
        { name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
      ],
      bureauNumber: 7,
      escapeType: 'yin',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/伏吟/)
  })

  it('uses neutral palace-fly bullet when palaces exist without pattern signals', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        {
          position: 2,
          name: '坤',
          heavenStem: '辛',
          earthStem: '乙',
          door: '开门',
          star: '天心',
          isCenter: false,
        },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/先确认局数|读宫顺序/)
    // 误判提醒里可提伏吟/反吟；选型白话本身不得当格局未检出时注入
    const tipBody = hint.split('避免误判')[0] ?? hint
    expect(tipBody).not.toMatch(/伏吟|反吟/)
  })

  it('does not treat fu-yin stem shells without palace anchor as fu yin signal', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [{ heavenStem: '庚', earthStem: '庚', isCenter: false }],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    const tipBody = hint.split('避免误判')[0] ?? hint
    expect(tipBody).not.toMatch(/伏吟/)
  })

  it('does not treat invalid bureau shells as escape-bureau signal for topic priority', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [{ position: 1 }],
      bureauNumber: 0,
      escapeType: 'yang',
    })

    expect(hint).not.toContain('知识提示（阴阳遁与局数）')
  })

  it('prefers qimen palace-fly topic with 反吟 bullet when fanYin is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        { position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false },
        { position: 9, name: '离', heavenStem: '甲', earthStem: '庚', isCenter: false },
        { position: 5, name: '中', heavenStem: '戊', earthStem: '戊', isCenter: true },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/反吟/)
  })

  it('prefers qimen palace-fly topic with 击刑 bullet when ji-xing is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        {
          position: 3,
          name: '震',
          heavenStem: '戊',
          earthStem: '甲',
          door: '休门',
          star: '天英',
          isCenter: false,
        },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/击刑/)
  })

  it('prefers qimen palace-fly topic with 入墓 bullet when ru-mu is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        {
          position: 2,
          name: '坤',
          heavenStem: '甲',
          earthStem: '丙',
          door: '休门',
          star: '天英',
          isCenter: false,
        },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/入墓/)
  })

  it('prefers qimen palace-fly topic with 门迫 bullet when door pressure is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        {
          position: 2,
          name: '坤',
          heavenStem: '辛',
          earthStem: '乙',
          door: '伤门',
          star: '天心',
          isCenter: false,
        },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/门迫/)
  })

  it('prefers qimen palace-fly topic with 星迫 bullet when star pressure is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [
        {
          position: 6,
          name: '乾',
          heavenStem: '辛',
          earthStem: '乙',
          door: '开门',
          star: '天英',
          isCenter: false,
        },
      ],
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/星迫/)
  })

  it('prefers qimen palace-fly topic with 空亡 bullet when hour kong-wang is present', () => {
    const hint = buildFollowUpKnowledgeHint('qimen', {
      palaces: [{ position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false }],
      xunShou: '甲子',
      hour: '甲戌',
      bureauNumber: 3,
      escapeType: 'yang',
    })

    expect(hint).toContain('知识提示（飞宫盘面读法）')
    expect(hint).toMatch(/空亡/)
  })

  it('prefers six-relations topic when sixRelations/spirits present without useGod', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {
      sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
      sixSpirits: ['青龙', '玄武', '白虎', '螣蛇', '勾陈', '朱雀'],
    })

    expect(hint).toContain('知识提示（六亲六神读法）')
  })

  it('does not inject knowledge hint for bare liuyao chart shells', () => {
    const hint = buildFollowUpKnowledgeHint('liuyao', {})

    expect(hint).toBe('')
  })

  it('prefers bazi roots topic when dayMasterRoots present', () => {
    const hint = buildFollowUpKnowledgeHint('bazi', {
      dayMasterRoots: { dayMaster: '甲', hasRoot: true, rootedPillars: ['month'] },
    })

    expect(hint).toContain('知识提示（藏干与通根）')
  })

  it('prefers bazi ten-gods topic when month ten-god present', () => {
    const hint = buildFollowUpKnowledgeHint('bazi', {
      tenGods: { byPillar: { month: '正官' } },
    })

    expect(hint).toContain('知识提示（十神基础角色）')
  })

  it('returns empty bazi knowledge hint when chart was skipped', () => {
    const hint = buildFollowUpKnowledgeHint('bazi', {
      skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
    })

    expect(hint).toBe('')
  })

  it('skips method recap when bazi chart was skipped but keeps category action', () => {
    const hint = buildFollowUpKnowledgeHint(
      'bazi',
      { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' },
      'relationship',
    )

    expect(hint).not.toContain('议题回扣')
    expect(hint).not.toMatch(/正财|正官|比肩/)
    expect(hint).toContain('议题行动')
  })

  it('returns zhougong dream-core hint', () => {
    const hint = buildFollowUpKnowledgeHint('zhougong', { keywords: ['考试'] })

    expect(hint).toContain('知识提示（梦象核心读法）')
    expect(hint).toMatch(/同议题消歧|感情→|fortune/)
  })

  it('returns palmistry main-lines hint', () => {
    const hint = buildFollowUpKnowledgeHint('palmistry', { lifeLine: '主线尚稳' })

    expect(hint).toContain('知识提示（主线与压力纹）')
    expect(hint).toMatch(/同议题消歧|事业→|结合用户问题/)
  })

  it('skips zhougong knowledge hint for blank dream shells', () => {
    const hint = buildFollowUpKnowledgeHint(
      'zhougong',
      {
        keywords: ['', '   '],
        categories: [{ name: '   ' }],
        fortune: 'invalid',
      },
      'relationship',
    )

    expect(hint).not.toMatch(/知识提示（/)
    expect(hint).not.toContain('议题回扣')
    expect(hint).toContain('议题行动')
  })

  it('skips palmistry knowledge hint for blank line shells', () => {
    const hint = buildFollowUpKnowledgeHint(
      'palmistry',
      {
        lineSummary: '   ',
        lifeLine: '',
        headLine: '   ',
        heartLine: '',
      },
      'career',
    )

    expect(hint).not.toMatch(/知识提示（/)
    expect(hint).not.toContain('议题回扣')
    expect(hint).toContain('议题行动')
  })

  it('skips liuyao knowledge hint for blank chart shells', () => {
    const hint = buildFollowUpKnowledgeHint(
      'liuyao',
      { question: '最近工作节奏很乱，六爻能看出什么？' },
      'career',
    )

    expect(hint).not.toMatch(/知识提示（/)
    expect(hint).not.toContain('议题回扣')
    expect(hint).toContain('议题行动')
  })

  it('skips qimen knowledge hint for blank chart shells', () => {
    const hint = buildFollowUpKnowledgeHint(
      'qimen',
      { question: '当前局势该怎么看？' },
      'fortune',
    )

    expect(hint).not.toMatch(/知识提示（/)
    expect(hint).not.toContain('议题回扣')
    expect(hint).toContain('议题行动')
  })

  it('skips fortune-only dream recap without keywords or theme', () => {
    const hint = buildFollowUpKnowledgeHint(
      'zhougong',
      { keywords: [], categories: [], fortune: 'neutral' },
      'dream',
    )

    expect(hint).not.toMatch(/知识提示（/)
    expect(hint).not.toContain('议题回扣')
    expect(hint).toContain('议题行动')
  })

  it('appends category recap for liuyao wealth', () => {
    const hint = buildFollowUpKnowledgeHint(
      'liuyao',
      { useGod: { relation: '妻财', yaoPositions: [4] } },
      'wealth',
    )

    expect(hint).toContain('知识提示（世应与用神）')
    expect(hint).toContain('议题回扣')
  })

  it('appends dream category recap for zhougong', () => {
    const hint = buildFollowUpKnowledgeHint('zhougong', { keywords: ['考试'] }, 'relationship')

    expect(hint).toContain('知识提示（梦象核心读法）')
    expect(hint).toContain('议题回扣')
  })
})
