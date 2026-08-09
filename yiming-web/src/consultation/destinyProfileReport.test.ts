import { describe, expect, it, vi } from 'vitest'
import {
  DESTINY_PROFILE_PROMPT_VERSION,
  buildDestinyProfileReportPrompt,
  generateDestinyProfileReport,
  parseDestinyProfileReport,
} from './destinyProfileReport'

const validNatalReport = {
  schemaVersion: DESTINY_PROFILE_PROMPT_VERSION,
  topic: 'natal',
  title: '火性日主的求知与表达主轴',
  executiveSummary: '丙火日主生于卯月，月令木旺为火提供持续来源，月柱劫财又放大同类竞争与自主意识。日坐申金使表达与现实反馈之间形成张力，时柱甲午进一步强化学习、输出和理想驱动。这组结构更像持续把理解转化为表达的命局，而不是简单的吉凶标签。',
  chartThesis: {
    pattern: '木火相生为主轴，申金形成现实校验。',
    dayMaster: '日主丙火，程序强弱标签为趋于平衡，属于启发式判断。',
    keyMechanism: '印星生身与劫财并见，使吸收、表达和自主竞争同时存在。',
  },
  sections: [
    ['constitution', '气质底色', '木火相生形成主动理解和表达的底色。'],
    ['structure', '结构重心', '卯月与甲午共同把印比结构推到前景。'],
    ['expression', '表达方式', '丙火与申金相对，使表达需要经现实反馈打磨。'],
    ['lifePattern', '长期模式', '学习、重构和输出容易形成反复出现的长期循环。'],
  ].map(([key, title, finding]) => ({
    key,
    title,
    finding,
    evidence: [
      { signal: `证据一：${key}`, interpretation: '直接来自程序命盘字段。' },
      { signal: `证据二：${key}`, interpretation: '与第一条共同约束解释。' },
    ],
    userMeaning: '你更适合在理解之后形成自己的表达体系，同时用现实反馈校正。',
  })),
  strengths: ['持续学习与重构能力', '把抽象理解转化为表达'],
  challenges: ['同类竞争可能放大自我要求', '理想表达需要现实反馈校正'],
  practicalGuidance: ['保留独立研究空间', '用可验证成果校正判断'],
  timing: {
    scope: '长期本命结构',
    opportunities: ['木火得到支持时更易形成持续输出'],
    pressures: ['金水过强时需要先处理现实约束'],
    windows: [],
  },
  knowledgeBasis: [{ title: '日主强弱', application: '用于约束丙火强弱解释，不作为绝对定论。' }],
  confidence: { level: '中等', reason: '四柱与十神是程序事实，性格映射属于传统命理解释。' },
  boundary: '本报告用于传统文化体验与自我观察，不替代现实专业判断。',
}

const input = {
  topic: 'natal' as const,
  subjectName: '测试用户',
  question: '本命格局如何？',
  birthFacts: ['1879-03-14', '11:30 LMT'],
  divinationData: {
    pillars: { year: '己卯', month: '丁卯', day: '丙申', hour: '甲午' },
    dayMaster: '丙',
    tenGods: { byPillar: { month: '劫财' } },
  },
  programSignals: ['日主：丙（趋于平衡）', '十神：月劫财'],
}

describe('destiny profile report prompt', () => {
  it('builds a profile-specific prompt instead of a generic decision report', () => {
    const prompt = buildDestinyProfileReportPrompt(input)
    expect(prompt).toContain('不是提供通用心理安慰')
    expect(prompt).toContain('本命格局档案')
    expect(prompt).toContain('constitution、structure、expression、lifePattern')
    expect(prompt).toContain('禁止使用 7 天、30 天、90 天行动模板')
    expect(prompt).toContain('己卯')
  })

  it('parses a grounded report and rejects the old generic fallback wording', () => {
    expect(parseDestinyProfileReport(JSON.stringify(validNatalReport), 'natal')?.title).toBe(validNatalReport.title)
    expect(parseDestinyProfileReport(JSON.stringify({
      ...validNatalReport,
      executiveSummary: `${validNatalReport.executiveSummary}，已有线索足以做初步判断。`,
    }), 'natal')).toBeNull()
  })

  it('does not label invalid model output as a generated report', async () => {
    const generate = vi.fn().mockResolvedValue('{"topic":"natal"}')
    await expect(generateDestinyProfileReport(input, generate)).rejects.toThrow('未通过专用结构与内容质量校验')
  })
})
