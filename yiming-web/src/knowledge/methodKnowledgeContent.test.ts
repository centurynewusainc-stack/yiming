import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { parseBaziKnowledgeTopic } from './baziKnowledgeParser'
import { BAZI_KNOWLEDGE_FIXED_SECTION_ORDER } from './baziKnowledgeSchema'
import { selectLiuyaoKnowledgeTopicIds, buildLiuyaoKnowledgePromptContext } from './liuyaoPromptContext'
import { selectQimenKnowledgeTopicIds, buildQimenKnowledgePromptContext } from './qimenPromptContext'

const FIXED = [...BAZI_KNOWLEDGE_FIXED_SECTION_ORDER]

const assertThemeDir = (
  domain: 'liuyao' | 'qimen' | 'zhougong' | 'palmistry',
  dir: string,
) => {
  const files = readdirSync(dir).filter((name) => name.endsWith('.md'))
  expect(files.length).toBeGreaterThan(0)

  for (const file of files) {
    const raw = readFileSync(path.join(dir, file), 'utf8')
    const parsed = parseBaziKnowledgeTopic(raw, { domain, slug: file.replace(/\.md$/, '') })
    expect(parsed.normalizedFrontmatter.domain).toBe(domain)
    expect(parsed.normalizedFrontmatter.title.length).toBeGreaterThan(0)
    expect(parsed.sections.map((section) => section.heading)).toEqual(FIXED)
  }
}

describe('liuyao/qimen knowledge themes', () => {
  it('keeps fixed section order for liuyao themes', () => {
    assertThemeDir('liuyao', path.resolve(process.cwd(), 'knowledge/liuyao/themes'))
  })

  it('keeps fixed section order for qimen themes', () => {
    assertThemeDir('qimen', path.resolve(process.cwd(), 'knowledge/qimen/themes'))
  })

  it('keeps fixed section order for zhougong/palmistry themes', () => {
    assertThemeDir('zhougong', path.resolve(process.cwd(), 'knowledge/zhougong/themes'))
    assertThemeDir('palmistry', path.resolve(process.cwd(), 'knowledge/palmistry/themes'))
  })

  it('selects liuyao topics by chart signals', () => {
    const ids = selectLiuyaoKnowledgeTopicIds({
      sixRelations: ['兄弟'],
      movingLines: [1],
      yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['x'] },
    })
    expect(ids).toContain('liuyao.world-response-use-god')
    expect(ids).toContain('liuyao.six-relations-spirits')
    expect(ids).toContain('liuyao.moving-day-relations')
    expect(ids).toContain('liuyao.yingqi-window')
    expect(buildLiuyaoKnowledgePromptContext({ movingLines: [2] })).toContain('六爻知识依据')
    expect(buildLiuyaoKnowledgePromptContext({ movingLines: [2] })).toContain('知识依据：<中文主题名>')
  })

  it('does not select yingqi-window for empty yingQi objects', () => {
    const ids = selectLiuyaoKnowledgeTopicIds({
      useGod: { relation: '应爻', yaoPositions: [6] },
      yingQi: {},
    })
    expect(ids).toContain('liuyao.world-response-use-god')
    expect(ids).not.toContain('liuyao.yingqi-window')
    expect(ids).not.toContain('liuyao.moving-day-relations')
  })

  it('does not select moving-day-relations when movingLines is empty', () => {
    const ids = selectLiuyaoKnowledgeTopicIds({
      movingLines: [],
      useGod: { relation: '应爻', yaoPositions: [6] },
    })
    expect(ids).toContain('liuyao.world-response-use-god')
    expect(ids).not.toContain('liuyao.moving-day-relations')
  })

  it('does not treat blank useGod shells as use-god chart signals for follow-up topic priority', async () => {
    const { pickLiuyaoFollowUpTopicId } = await import('./liuyaoPromptContext')
    const chart = {
      useGod: { relation: '   ', yaoPositions: [6] },
      sixRelations: ['兄弟', '子孙', '官鬼', '妻财', '父母', '父母'],
      worldYao: 3,
      responseYao: 6,
    }
    expect(pickLiuyaoFollowUpTopicId(chart)).toBe('liuyao.six-relations-spirits')
  })

  it('does not select moving-day-relations for blank dayBranch/monthBranch shells', async () => {
    const chart = {
      worldYao: 3,
      responseYao: 6,
      yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      dayBranch: '   ',
      monthBranch: '  ',
      useGod: { relation: '官鬼', yaoPositions: [3] },
    }
    expect(selectLiuyaoKnowledgeTopicIds(chart)).not.toContain('liuyao.moving-day-relations')
    const { pickLiuyaoFollowUpTopicId } = await import('./liuyaoPromptContext')
    expect(pickLiuyaoFollowUpTopicId(chart)).not.toBe('liuyao.moving-day-relations')
  })

  it('does not select moving-day-relations for empty changedRelations/movingRelations shells', async () => {
    for (const chart of [
      { changedRelations: [{}] },
      { movingRelations: [{}] },
      { changedRelations: [{ relation: '   ' }] },
    ]) {
      expect(selectLiuyaoKnowledgeTopicIds(chart)).not.toContain('liuyao.moving-day-relations')
    }
    const { pickLiuyaoFollowUpTopicId } = await import('./liuyaoPromptContext')
    expect(pickLiuyaoFollowUpTopicId({ changedRelations: [{}] })).not.toBe(
      'liuyao.moving-day-relations',
    )
  })

  it('does not select six-relations-spirits for empty sixRelations/sixSpirits shells', async () => {
    for (const chart of [
      { sixRelations: [] },
      { sixSpirits: [] },
      { sixRelations: [], sixSpirits: [] },
      { sixRelations: ['', '   '] },
      { sixSpirits: [''] },
    ]) {
      expect(selectLiuyaoKnowledgeTopicIds(chart)).not.toContain('liuyao.six-relations-spirits')
    }
    const { pickLiuyaoFollowUpTopicId } = await import('./liuyaoPromptContext')
    expect(pickLiuyaoFollowUpTopicId({ sixRelations: [] })).not.toBe('liuyao.six-relations-spirits')
    expect(pickLiuyaoFollowUpTopicId({ sixRelations: ['   '] })).not.toBe('liuyao.six-relations-spirits')
  })

  it('selects qimen topics by chart signals', () => {
    const ids = selectQimenKnowledgeTopicIds({
      palaces: [{ position: 1 }],
      meta: { palaceEngine: 'zhuanpan-fly-v1' },
    })
    expect(ids).toContain('qimen.palace-fly-reading')
    expect(buildQimenKnowledgePromptContext({ palaces: [{ position: 1 }] })).toContain('奇门知识依据')
    expect(buildQimenKnowledgePromptContext({ palaces: [{ position: 1 }] })).toContain('使用边界')
  })

  it('does not inject liuyao report knowledge for blank chart shells', () => {
    expect(selectLiuyaoKnowledgeTopicIds({})).toEqual([])
    expect(buildLiuyaoKnowledgePromptContext({})).toBe('')
    expect(buildLiuyaoKnowledgePromptContext({ question: 'test' })).toBe('')
  })

  it('does not inject qimen report knowledge for blank chart shells', () => {
    expect(selectQimenKnowledgeTopicIds({})).toEqual([])
    expect(buildQimenKnowledgePromptContext({})).toBe('')
    expect(buildQimenKnowledgePromptContext({ question: 'test' })).toBe('')
  })

  it('does not inject liuyao/qimen follow-up knowledge for blank chart shells', async () => {
    const { pickLiuyaoFollowUpTopicId, buildLiuyaoFollowUpKnowledgeHint } = await import('./liuyaoPromptContext')
    const { pickQimenFollowUpTopicId, buildQimenFollowUpKnowledgeHint } = await import('./qimenPromptContext')
    expect(pickLiuyaoFollowUpTopicId({})).toBeNull()
    expect(buildLiuyaoFollowUpKnowledgeHint({})).toBe('')
    expect(pickQimenFollowUpTopicId({})).toBeNull()
    expect(buildQimenFollowUpKnowledgeHint({})).toBe('')
  })

  it('does not select palace-fly-reading when palaces is empty', () => {
    const ids = selectQimenKnowledgeTopicIds({
      palaces: [],
      meta: { palaceEngine: 'zhuanpan-fly-v1' },
      usefulGod: { relationHint: '开门', palacePosition: 6, direction: '西北' },
    })
    expect(ids).toContain('qimen.duty-and-useful-palace')
    expect(ids).not.toContain('qimen.palace-fly-reading')
  })

  it('does not select palace-fly-reading for blank palace shells', () => {
    const ids = selectQimenKnowledgeTopicIds({
      palaces: [{}],
      meta: { palaceEngine: 'zhuanpan-fly-v1' },
    })
    expect(ids).not.toContain('qimen.palace-fly-reading')
  })

  it('does not select escape-bureau for invalid bureau shells', () => {
    for (const chart of [
      {},
      { escapeType: 'yang', bureauNumber: 0 },
      { escapeType: '', bureauNumber: 3 },
      { bureauNumber: 3 },
    ]) {
      expect(selectQimenKnowledgeTopicIds(chart)).not.toContain('qimen.escape-bureau')
      expect(buildQimenKnowledgePromptContext(chart)).not.toContain('阴阳遁与局数')
    }
    const valid = selectQimenKnowledgeTopicIds({ escapeType: 'yang', bureauNumber: 3 })
    expect(valid).toContain('qimen.escape-bureau')
    expect(buildQimenKnowledgePromptContext({ escapeType: 'yang', bureauNumber: 3 })).toContain(
      '阴阳遁与局数',
    )
  })

  it('does not treat blank usefulGod shells as chart signals', async () => {
    const { pickQimenFollowUpTopicId } = await import('./qimenPromptContext')
    expect(pickQimenFollowUpTopicId({ usefulGod: {} })).not.toBe('qimen.duty-and-useful-palace')
    expect(pickQimenFollowUpTopicId({ usefulGod: { relationHint: '   ', palacePosition: 1, direction: '坎' } })).not.toBe(
      'qimen.duty-and-useful-palace',
    )
    expect(
      pickQimenFollowUpTopicId({ usefulGod: { relationHint: '开门', palacePosition: 0, direction: '坎' } }),
    ).not.toBe('qimen.duty-and-useful-palace')
  })

  it('does not treat blank duty door/chief shells as duty anchor signals', async () => {
    const { pickQimenFollowUpTopicId } = await import('./qimenPromptContext')
    expect(pickQimenFollowUpTopicId({ year: '甲子', dutyDoor: '   ', dutyChief: '' })).toBe('qimen.action-window')
    expect(pickQimenFollowUpTopicId({ dutyDoor: '开门' })).toBe('qimen.duty-and-useful-palace')
    expect(pickQimenFollowUpTopicId({ dutyChief: '天辅' })).toBe('qimen.duty-and-useful-palace')
  })

  it('prioritizes palace-fly topic when fan yin is present', async () => {
    const { pickQimenFollowUpTopicId } = await import('./qimenPromptContext')
    expect(
      pickQimenFollowUpTopicId({
        usefulGod: { relationHint: '开门' },
        palaces: [
          { position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false },
          { position: 9, name: '离', heavenStem: '甲', earthStem: '庚', isCenter: false },
        ],
      }),
    ).toBe('qimen.palace-fly-reading')
  })

  it('does not select zhougong dream topic for blank dream shells', async () => {
    const { pickZhougongFollowUpTopicId } = await import('./zhougongPromptContext')
    expect(
      pickZhougongFollowUpTopicId({
        keywords: ['', '   '],
        categories: [{ name: '   ' }],
        fortune: 'invalid',
      }),
    ).toBeNull()
    expect(pickZhougongFollowUpTopicId({ keywords: ['考试'] })).toBe('zhougong.dream-core-signals')
  })

  it('does not select palmistry topic for blank line shells', async () => {
    const { pickPalmistryFollowUpTopicId } = await import('./palmistryPromptContext')
    expect(
      pickPalmistryFollowUpTopicId({
        lineSummary: '   ',
        lifeLine: '',
        headLine: '   ',
        heartLine: '',
      }),
    ).toBeNull()
    expect(pickPalmistryFollowUpTopicId({ lifeLine: '主线尚稳' })).toBe('palmistry.main-lines-pressure')
  })

  it('does not inject zhougong report knowledge for blank dream shells', async () => {
    const { buildZhougongKnowledgePromptContext } = await import('./zhougongPromptContext')
    expect(
      buildZhougongKnowledgePromptContext({
        keywords: ['', '   '],
        categories: [{ name: '   ' }],
        fortune: 'invalid',
      }),
    ).toBe('')
    expect(buildZhougongKnowledgePromptContext({ keywords: ['考试'] })).toContain('解梦知识依据')
  })

  it('does not inject palmistry report knowledge for blank line shells', async () => {
    const { buildPalmistryKnowledgePromptContext } = await import('./palmistryPromptContext')
    expect(
      buildPalmistryKnowledgePromptContext({
        lineSummary: '   ',
        lifeLine: '',
        headLine: '   ',
        heartLine: '',
      }),
    ).toBe('')
    expect(buildPalmistryKnowledgePromptContext({ lifeLine: '主线尚稳' })).toContain('手相知识依据')
  })

  it('keeps meaningful depth for interpretation sections', () => {
    for (const domain of ['liuyao', 'qimen', 'zhougong', 'palmistry', 'bazi'] as const) {
      const dir = path.resolve(process.cwd(), `knowledge/${domain}/themes`)
      const files = readdirSync(dir).filter((name) => name.endsWith('.md'))
      for (const file of files) {
        const raw = readFileSync(path.join(dir, file), 'utf8')
        const what = raw.match(/# What It Is\n([\s\S]*?)\n# /)
        expect(what?.[1]?.trim().length ?? 0, `${domain}/${file} What It Is`).toBeGreaterThanOrEqual(370)
        const why = raw.match(/# Why It Matters\n([\s\S]*?)\n# /)
        expect(why?.[1]?.trim().length ?? 0, `${domain}/${file} Why It Matters`).toBeGreaterThanOrEqual(370)
        const rules = raw.match(/# Interpretation Rules\n([\s\S]*?)\n# /)
        expect(rules?.[1]?.trim().length ?? 0, `${domain}/${file} Interpretation Rules`).toBeGreaterThanOrEqual(390)
        expect(rules?.[1] ?? '', `${domain}/${file} Interpretation Rules blank-shell note`).toMatch(
          /空壳|仅标点|未检出|实质/,
        )
        const misreadings = raw.match(/# Common Misreadings\n([\s\S]*?)\n# /)
        expect(misreadings?.[1]?.trim().length ?? 0, `${domain}/${file} Common Misreadings`).toBeGreaterThanOrEqual(370)
        expect(misreadings?.[1] ?? '', `${domain}/${file} blank-shell note`).toMatch(/空壳|仅标点|未检出/)
        const signals = raw.match(/# Signals\n([\s\S]*?)\n# /)
        expect(signals?.[1]?.trim().length ?? 0, `${domain}/${file} Signals`).toBeGreaterThanOrEqual(370)
        expect(signals?.[1] ?? '', `${domain}/${file} Signals blank-shell note`).toMatch(
          /空壳|仅标点|未检出|实质/,
        )
        const guidance = raw.match(/# Output Guidance\n([\s\S]*?)(?:\n# |\s*$)/)
        expect(guidance?.[1]?.trim().length ?? 0, `${domain}/${file} Output Guidance`).toBeGreaterThanOrEqual(370)
        expect(guidance?.[1] ?? '', `${domain}/${file} blank-shell guidance`).toMatch(/空壳|仅标点|未检出/)
      }
    }
  })

  it('keeps category mapping anchors in core method themes', () => {
    const liuyaoUseGod = readFileSync(
      path.resolve(process.cwd(), 'knowledge/liuyao/themes/world-response-use-god.md'),
      'utf8',
    )
    expect(liuyaoUseGod).toContain('家庭/房产/学业→父母')
    expect(liuyaoUseGod).toContain('财运/感情→妻财')
    expect(liuyaoUseGod).toContain('事业/综合运势→官鬼')
    expect(liuyaoUseGod).toContain('同六亲消歧')
    expect(liuyaoUseGod).toContain('议题行动对齐')
    expect(liuyaoUseGod).toContain('综合运势先稳住节奏再加减码')
    expect(liuyaoUseGod).toContain('月破')
    expect(liuyaoUseGod).toContain('日破')
    expect(liuyaoUseGod).toContain('化进')
    expect(liuyaoUseGod).toContain('化退')
    expect(liuyaoUseGod).toContain('世应地支六害')
    expect(liuyaoUseGod).toContain('世应地支相刑')
    expect(liuyaoUseGod).toContain('日害')
    expect(liuyaoUseGod).toContain('月害')
    expect(liuyaoUseGod).toContain('日刑')
    expect(liuyaoUseGod).toContain('月刑')
    expect(liuyaoUseGod).toContain('日半合')
    expect(liuyaoUseGod).toContain('月半合')
    expect(liuyaoUseGod).toContain('三合')
    expect(liuyaoUseGod).toContain('先稳住再加压')

    const liuyaoYingQi = readFileSync(
      path.resolve(process.cwd(), 'knowledge/liuyao/themes/yingqi-window.md'),
      'utf8',
    )
    expect(liuyaoYingQi).toContain('议题时间窗对齐')
    expect(liuyaoYingQi).toContain('综合运势看节奏指标与加减码')

    const qimenUseful = readFileSync(
      path.resolve(process.cwd(), 'knowledge/qimen/themes/duty-and-useful-palace.md'),
      'utf8',
    )
    expect(qimenUseful).toContain('事业/综合→开门')
    expect(qimenUseful).toContain('财运→生门')
    expect(qimenUseful).toContain('家庭/感情→休门')
    expect(qimenUseful).toContain('同门象消歧')
    expect(qimenUseful).toContain('议题行动对齐')
    expect(qimenUseful).toContain('综合运势先稳住节奏再加减码')

    const qimenAction = readFileSync(
      path.resolve(process.cwd(), 'knowledge/qimen/themes/action-window.md'),
      'utf8',
    )
    expect(qimenAction).toContain('议题行动对齐')
    expect(qimenAction).toContain('综合运势看节奏指标与加减码')

    const qimenFly = readFileSync(
      path.resolve(process.cwd(), 'knowledge/qimen/themes/palace-fly-reading.md'),
      'utf8',
    )
    expect(qimenFly).toContain('击刑')
    expect(qimenFly).toContain('入墓')
    expect(qimenFly).toContain('门迫')
    expect(qimenFly).toContain('星迫')
    expect(qimenFly).toContain('空亡')
    expect(qimenFly).toContain('反吟')
    expect(qimenFly).toContain('伏吟')

    const dream = readFileSync(
      path.resolve(process.cwd(), 'knowledge/zhougong/themes/dream-core-signals.md'),
      'utf8',
    )
    expect(dream).toContain('感情→关系边界/互动试探')
    expect(dream).toMatch(/不是预言|象征提醒/)
    expect(dream).toContain('同议题消歧')
    expect(dream).toContain('议题行动对齐')
    expect(dream).toContain('综合运势侧重醒后节奏指标与是否加减码')

    const palm = readFileSync(
      path.resolve(process.cwd(), 'knowledge/palmistry/themes/main-lines-pressure.md'),
      'utf8',
    )
    expect(palm).toContain('事业→智慧线与分心项')
    expect(palm).toContain('医疗诊断')
    expect(palm).toContain('同议题消歧')
    expect(palm).toContain('议题行动对齐')
    expect(palm).toContain('综合运势先稳住节奏再谈加减码')

    const tenGods = readFileSync(
      path.resolve(process.cwd(), 'knowledge/bazi/themes/ten-gods-basics.md'),
      'utf8',
    )
    expect(tenGods).toContain('事业→官杀与食伤输出')
    expect(tenGods).toContain('家庭→印星与责任承托')
    expect(tenGods).toContain('同十神消歧')
    expect(tenGods).toContain('议题行动对齐')
    expect(tenGods).toContain('综合运势先稳住节奏再加减码')

    const timing = readFileSync(
      path.resolve(process.cwd(), 'knowledge/bazi/themes/timing-phase-judgment.md'),
      'utf8',
    )
    expect(timing).toContain('日月半合')
    expect(timing).toContain('日时六害')
    expect(timing).toContain('年日相刑')
    expect(timing).toContain('年月半合')
    expect(timing).toContain('年时半合')
    expect(timing).toContain('空亡')
    expect(timing).toContain('先小范围确认再加码')
    expect(timing).toContain('先降压对齐再小步调整')
    expect(timing).toContain('先验证再加压')
  })

  it('requires topic action alignment across all method themes', () => {
    for (const domain of ['liuyao', 'qimen', 'zhougong', 'palmistry', 'bazi'] as const) {
      const dir = path.resolve(process.cwd(), `knowledge/${domain}/themes`)
      const files = readdirSync(dir).filter((name) => name.endsWith('.md'))
      for (const file of files) {
        const raw = readFileSync(path.join(dir, file), 'utf8')
        expect(
          /议题行动对齐|议题时间窗对齐/.test(raw),
          `${domain}/${file} missing category action alignment`,
        ).toBe(true)
      }
    }
  })

  it('requires Chinese knowledge basis labels in Output Guidance (no theme slugs)', () => {
    for (const domain of ['liuyao', 'qimen', 'zhougong', 'palmistry', 'bazi'] as const) {
      const dir = path.resolve(process.cwd(), `knowledge/${domain}/themes`)
      const files = readdirSync(dir).filter((name) => name.endsWith('.md'))
      for (const file of files) {
        const raw = readFileSync(path.join(dir, file), 'utf8')
        const titleMatch = raw.match(/^title:\s*(.+)$/m)
        const title = titleMatch?.[1]?.trim()
        expect(title, `${domain}/${file} missing title`).toBeTruthy()
        expect(raw).toContain(`知识依据：${title}`)
        expect(raw).not.toMatch(/知识依据：[a-z]+\.[a-z0-9-]+/)
      }
    }
  })
})
