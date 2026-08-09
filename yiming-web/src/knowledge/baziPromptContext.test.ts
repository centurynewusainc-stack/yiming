import { describe, expect, it } from 'vitest'

import {
  buildBaziFollowUpKnowledgeHint,
  buildBaziKnowledgePromptContext,
  pickBaziFollowUpTopicId,
  selectBaziKnowledgeTopicIds,
} from './baziPromptContext'

describe('baziPromptContext topic selection', () => {
  it('keeps core structural themes when chart has valid signals', () => {
    const ids = selectBaziKnowledgeTopicIds({ dayMaster: '甲' })
    expect(ids).toEqual(
      expect.arrayContaining([
        'bazi.day-master-strength',
        'bazi.five-elements-balance',
        'bazi.useful-god-direction',
      ]),
    )
  })

  it('does not inject knowledge topics for empty bazi chart shells', () => {
    expect(selectBaziKnowledgeTopicIds({})).toEqual([])
    expect(pickBaziFollowUpTopicId({})).toBeNull()
    expect(buildBaziKnowledgePromptContext({})).toBe('')
    expect(buildBaziFollowUpKnowledgeHint({})).toBe('')
  })

  it('adds ten-gods and timing when chart signals are present', () => {
    const ids = selectBaziKnowledgeTopicIds({
      tenGods: { summary: ['正印'] },
      dayMasterStrength: { label: '偏弱' },
    })

    expect(ids).toContain('bazi.ten-gods-basics')
    expect(ids).toContain('bazi.timing-phase-judgment')
  })

  it('does not select ten-gods-basics for empty tenGods shells', () => {
    for (const tenGods of [{}, [], { summary: [] }, { byPillar: {} }] as const) {
      expect(selectBaziKnowledgeTopicIds({ tenGods })).not.toContain('bazi.ten-gods-basics')
    }
    expect(pickBaziFollowUpTopicId({ tenGods: {} })).not.toBe('bazi.ten-gods-basics')
  })

  it('does not select day-master-strength for blank dayMaster shells without strength', () => {
    for (const dayMaster of ['', '   ', null] as const) {
      const chart = { dayMaster }
      expect(selectBaziKnowledgeTopicIds(chart)).not.toContain('bazi.day-master-strength')
      expect(pickBaziFollowUpTopicId(chart)).not.toBe('bazi.day-master-strength')
      expect(buildBaziKnowledgePromptContext(chart)).not.toContain('bazi.day-master-strength')
      expect(buildBaziFollowUpKnowledgeHint(chart)).not.toContain('知识提示（日主强弱判断）')
    }
    const withStrength = { dayMaster: '   ', dayMasterStrength: { label: '偏弱' } }
    expect(selectBaziKnowledgeTopicIds(withStrength)).toContain('bazi.day-master-strength')
  })

  it('does not select timing-phase-judgment for empty twelveStages shells', () => {
    for (const twelveStages of [{}, { byPillar: {} }, { byPillar: { month: '   ' } }] as const) {
      expect(selectBaziKnowledgeTopicIds({ twelveStages })).not.toContain('bazi.timing-phase-judgment')
    }
  })

  it('does not select timing-phase-judgment for empty dayMasterStrength shells', () => {
    for (const dayMasterStrength of [{}, { label: '' }, { label: '   ' }, { label: 'unknown' }] as const) {
      expect(selectBaziKnowledgeTopicIds({ dayMasterStrength })).not.toContain('bazi.timing-phase-judgment')
    }
  })

  it('does not select hidden-stems-roots for empty dayMasterRoots/hiddenStems shells', () => {
    for (const chart of [
      {},
      { dayMasterRoots: {} },
      { dayMasterRoots: { hasRoot: false } },
      { dayMasterRoots: { dayMaster: '甲', hasRoot: true, rootedPillars: [] } },
      { hiddenStems: {} },
      { hiddenStems: { byPillar: {} } },
      { hiddenStems: { byPillar: { day: [] } } },
    ] as const) {
      expect(selectBaziKnowledgeTopicIds(chart)).not.toContain('bazi.hidden-stems-roots')
    }
  })

  it('adds timing theme and prefers its follow-up hint when day-month 半合 is present', () => {
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '戊', branch: '辰' },
        year: { stem: '庚', branch: '寅' },
        hour: { stem: '丙', branch: '午' },
      },
    }

    expect(selectBaziKnowledgeTopicIds(chart)).toContain('bazi.timing-phase-judgment')
    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日月半合')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先小范围确认再加码')
  })

  it('prefers 日月六冲 bullet when day-month 六冲 is present', () => {
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '午' },
        year: { stem: '庚', branch: '寅' },
        hour: { stem: '戊', branch: '辰' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日月六冲')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先降压对齐再小步调整')
  })

  it('prefers 日月六合 bullet when day-month 六合 is present', () => {
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '己', branch: '丑' },
        year: { stem: '庚', branch: '寅' },
        hour: { stem: '丙', branch: '巳' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日月六合')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先小范围确认再加码')
  })

  it('prefers 日月六害 bullet when day-month 六害 is present', () => {
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '己', branch: '未' },
        year: { stem: '庚', branch: '寅' },
        hour: { stem: '丙', branch: '午' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日月六害')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先降压对齐再小步调整')
  })

  it('prefers 日月相刑 bullet when day-month 相刑 is present', () => {
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '乙', branch: '卯' },
        year: { stem: '庚', branch: '申' },
        hour: { stem: '丙', branch: '巳' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日月相刑')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先降压对齐再小步调整')
  })

  it('prefers 空亡 bullet when only pillar kong-wang is present', () => {
    // 甲子日：旬空戌亥；年月时避开冲合刑害半合，仅月支戌空亡
    const chart = {
      fourPillars: {
        day: { stem: '甲', branch: '子' },
        month: { stem: '戊', branch: '戌' },
        year: { stem: '庚', branch: '寅' },
        hour: { stem: '丙', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('空亡')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('先验证再加压')
  })

  it('prefers 年月半合 bullet when only year-month 半合 is present', () => {
    // 年子月辰半合；日寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '戊', branch: '辰' },
        day: { stem: '丙', branch: '寅' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年月半合')
  })

  it('prefers 年月六合 bullet when only year-month 六合 is present', () => {
    // 年子月丑六合；日寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '己', branch: '丑' },
        day: { stem: '丙', branch: '寅' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年月六合')
  })

  it('prefers 年月六冲 bullet when only year-month 六冲 is present', () => {
    // 年子月午六冲；日巳时巳避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '午' },
        day: { stem: '戊', branch: '巳' },
        hour: { stem: '庚', branch: '巳' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年月六冲')
  })

  it('prefers 年月六害 bullet when only year-month 六害 is present', () => {
    // 年子月未六害；日寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '己', branch: '未' },
        day: { stem: '丙', branch: '寅' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年月六害')
  })

  it('prefers 年月相刑 bullet when only year-month 相刑 is present', () => {
    // 年子月卯相刑；日寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '乙', branch: '卯' },
        day: { stem: '丙', branch: '寅' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年月相刑')
  })

  it('prefers 年时半合 bullet when only year-hour 半合 is present', () => {
    // 年子时辰半合；月寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '庚', branch: '辰' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年时半合')
  })

  it('prefers 年时六合 bullet when only year-hour 六合 is present', () => {
    // 年子时丑六合；月寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '己', branch: '丑' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年时六合')
  })

  it('prefers 年时六冲 bullet when only year-hour 六冲 is present', () => {
    // 年子时午六冲；月巳日巳避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '戊', branch: '巳' },
        day: { stem: '丙', branch: '巳' },
        hour: { stem: '庚', branch: '午' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年时六冲')
  })

  it('prefers 年时六害 bullet when only year-hour 六害 is present', () => {
    // 年子时未六害；月寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '己', branch: '未' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年时六害')
  })

  it('prefers 年时相刑 bullet when only year-hour 相刑 is present', () => {
    // 年子时卯相刑；月寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '乙', branch: '卯' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年时相刑')
  })

  it('prefers 月时半合 bullet when only month-hour 半合 is present', () => {
    // 月子时辰半合；年寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '子' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '庚', branch: '辰' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('月时半合')
  })

  it('prefers 月时六合 bullet when only month-hour 六合 is present', () => {
    // 月子时丑六合；年寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '子' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '己', branch: '丑' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('月时六合')
  })

  it('prefers 月时六冲 bullet when only month-hour 六冲 is present', () => {
    // 月子时午六冲；年巳日巳避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '戊', branch: '巳' },
        month: { stem: '甲', branch: '子' },
        day: { stem: '丙', branch: '巳' },
        hour: { stem: '庚', branch: '午' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('月时六冲')
  })

  it('prefers 月时六害 bullet when only month-hour 六害 is present', () => {
    // 月子时未六害；年寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '子' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '己', branch: '未' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('月时六害')
  })

  it('prefers 月时相刑 bullet when only month-hour 相刑 is present', () => {
    // 月子时卯相刑；年寅日寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '子' },
        day: { stem: '戊', branch: '寅' },
        hour: { stem: '乙', branch: '卯' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('月时相刑')
  })

  it('prefers 日时半合 bullet when only day-hour 半合 is present', () => {
    // 日子时辰半合；年月寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '庚', branch: '辰' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日时半合')
  })

  it('prefers 日时六合 bullet when only day-hour 六合 is present', () => {
    // 日子时丑六合；年月寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '己', branch: '丑' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日时六合')
  })

  it('prefers 日时六冲 bullet when only day-hour 六冲 is present', () => {
    // 日子时午六冲；年月巳避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '戊', branch: '巳' },
        month: { stem: '丙', branch: '巳' },
        day: { stem: '甲', branch: '子' },
        hour: { stem: '庚', branch: '午' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日时六冲')
  })

  it('prefers 日时六害 bullet when only day-hour 六害 is present', () => {
    // 日子时未六害；年月寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '己', branch: '未' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日时六害')
  })

  it('prefers 日时相刑 bullet when only day-hour 相刑 is present', () => {
    // 日子时卯相刑；年月寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '寅' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '乙', branch: '卯' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('日时相刑')
  })

  it('prefers 年日半合 bullet when only day-year 半合 is present', () => {
    // 年辰日子半合；月寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '甲', branch: '辰' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年日半合')
  })

  it('prefers 年日六合 bullet when only day-year 六合 is present', () => {
    // 年丑日子六合；月寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '己', branch: '丑' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年日六合')
  })

  it('prefers 年日六冲 bullet when only day-year 六冲 is present', () => {
    // 年午日子六冲；月巳时巳避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '丙', branch: '午' },
        month: { stem: '戊', branch: '巳' },
        day: { stem: '甲', branch: '子' },
        hour: { stem: '庚', branch: '巳' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年日六冲')
  })

  it('prefers 年日六害 bullet when only day-year 六害 is present', () => {
    // 年未日子六害；月寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '己', branch: '未' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年日六害')
  })

  it('prefers 年日相刑 bullet when only day-year 相刑 is present', () => {
    // 年卯日子相刑；月寅时寅避开更高优先级柱对关系
    const chart = {
      fourPillars: {
        year: { stem: '乙', branch: '卯' },
        month: { stem: '丙', branch: '寅' },
        day: { stem: '戊', branch: '子' },
        hour: { stem: '庚', branch: '寅' },
      },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.timing-phase-judgment')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('年日相刑')
  })

  it('prefers 通根 bullet when hidden-stems-roots topic is selected', () => {
    const chart = {
      dayMasterRoots: { dayMaster: '甲', hasRoot: true, rootedPillars: ['month'] },
      hiddenStems: { byPillar: { day: ['甲'] } },
    }

    expect(pickBaziFollowUpTopicId(chart)).toBe('bazi.hidden-stems-roots')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('通根')
    expect(buildBaziFollowUpKnowledgeHint(chart)).toContain('知识提示（藏干与通根）')
  })

  it('uses neutral timing-phase bullet when only dayMasterStrength exists', () => {
    const hint = buildBaziFollowUpKnowledgeHint({
      dayMasterStrength: { label: '偏弱' },
    })

    expect(hint).toContain('知识提示（阶段与时机判断）')
    expect(hint).toMatch(/先结构，后时机|7\/30\/90|节奏管理|观察节点/)
    const tipBody = hint.split('避免误判')[0] ?? hint
    expect(tipBody).not.toMatch(/六冲|六合|六害|相刑|半合|空亡/)
  })

  it('skips topic selection when bazi chart was skipped', () => {
    const skipped = { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' }

    expect(pickBaziFollowUpTopicId(skipped)).toBeNull()
    expect(selectBaziKnowledgeTopicIds(skipped)).toEqual([])
    expect(buildBaziFollowUpKnowledgeHint(skipped)).toBe('')
    expect(buildBaziKnowledgePromptContext(skipped)).toContain('排盘已跳过')
    expect(buildBaziKnowledgePromptContext(skipped)).not.toContain('bazi.useful-god-direction')
  })

  it('renders only selected topic ids in prompt context', () => {
    const context = buildBaziKnowledgePromptContext({
      tenGods: { summary: ['正官'] },
    })

    expect(context).toContain('bazi.day-master-strength')
    expect(context).toContain('bazi.ten-gods-basics')
    expect(context).toContain('知识依据：<中文主题名>')
  })
})
