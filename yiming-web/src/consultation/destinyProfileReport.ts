import { omitBlankBaziDecorFields } from '../games/bazi/guardianBuddhaHint'
import { buildBaziKnowledgePromptContext } from '../knowledge/baziPromptContext'
import { getStructuredTextAnalysis } from '../masters/service'

export const DESTINY_PROFILE_PROMPT_VERSION = 'destiny-profile-v1'

export const DESTINY_PROFILE_TOPICS = [
  'natal',
  'career',
  'wealth',
  'relationship',
  'family',
  'fortune',
] as const

export type DestinyProfileTopic = (typeof DESTINY_PROFILE_TOPICS)[number]

type DestinyEvidence = {
  signal: string
  interpretation: string
}

export type DestinyProfileSection = {
  key: string
  title: string
  finding: string
  evidence: DestinyEvidence[]
  userMeaning: string
}

export type DestinyProfileReport = {
  schemaVersion: typeof DESTINY_PROFILE_PROMPT_VERSION
  topic: DestinyProfileTopic
  title: string
  executiveSummary: string
  chartThesis: {
    pattern: string
    dayMaster: string
    keyMechanism: string
  }
  sections: DestinyProfileSection[]
  strengths: string[]
  challenges: string[]
  practicalGuidance: string[]
  timing: {
    scope: string
    opportunities: string[]
    pressures: string[]
    windows: string[]
  }
  knowledgeBasis: Array<{
    title: string
    application: string
  }>
  confidence: {
    level: '偏强' | '中等' | '需观察'
    reason: string
  }
  boundary: string
}

const topicInstructions: Record<DestinyProfileTopic, { label: string; keys: string[]; focus: string }> = {
  natal: {
    label: '本命格局',
    keys: ['constitution', 'structure', 'expression', 'lifePattern'],
    focus: '解释日主强弱、月令与十神结构、天干地支作用、稳定性格与长期行为模式。不得写当前短期处境。',
  },
  career: {
    label: '事业结构',
    keys: ['talent', 'workStyle', 'environment', 'growthRisk'],
    focus: '解释事业相关的官杀、食伤、印比财结构，落到天赋、工作方式、适合环境和成长阻力。不得直接根据人物职业倒推。',
  },
  wealth: {
    label: '财富结构',
    keys: ['resourcePattern', 'earningMode', 'riskBoundary', 'accumulation'],
    focus: '解释财星、比劫、食伤与资源流动，区分赚钱方式、资源观、风险边界和积累节奏。不得给投资承诺。',
  },
  relationship: {
    label: '情感结构',
    keys: ['emotionalNeed', 'expression', 'attractionPattern', 'relationshipLesson'],
    focus: '解释日支、财星、食伤、印比等与亲密关系有关的结构，落到需求、表达、吸引模式和长期课题。不是星座配对。',
  },
  family: {
    label: '家庭结构',
    keys: ['familyRole', 'responsibility', 'supportPattern', 'boundary'],
    focus: '解释年柱月柱、印比等与原生家庭和责任承托有关的结构，落到家庭角色、责任、支持方式与边界。',
  },
  fortune: {
    label: '流年结构',
    keys: ['daYun', 'liuNian', 'interaction', 'opportunityAndRisk'],
    focus: '只解释程序给出的当前大运、流年及其与本命的冲合刑害、十神关系；说明这是规则投影，不把历史人物写成仍在世，也不使用泛化的 7/30/90 天模板。',
  },
}

const normalizeText = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''

const readTextArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(normalizeText).filter(Boolean) : []

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const cleanJsonText = (raw: string): string => {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  if (fenced?.[1]) return fenced[1].trim()
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  return start >= 0 && end > start ? raw.slice(start, end + 1) : raw.trim()
}

const bannedGenericCopy = [
  '再谈加减码',
  '已有线索足以做初步判断',
  '先做一个可撤回的小范围验证',
  '当前综合运势议题先看',
]

const bannedBiographyCopy = ['相对论', '诺贝尔', '专利局', '物理学家', '奇迹年']

const parseEvidence = (value: unknown): DestinyEvidence[] => {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!isRecord(item)) return []
    const signal = normalizeText(item.signal)
    const interpretation = normalizeText(item.interpretation)
    return signal && interpretation ? [{ signal, interpretation }] : []
  })
}

export const parseDestinyProfileReport = (
  raw: string,
  expectedTopic: DestinyProfileTopic,
): DestinyProfileReport | null => {
  try {
    const value: unknown = JSON.parse(cleanJsonText(raw))
    if (!isRecord(value)) return null
    if (value.schemaVersion !== DESTINY_PROFILE_PROMPT_VERSION || value.topic !== expectedTopic) return null

    const title = normalizeText(value.title)
    const executiveSummary = normalizeText(value.executiveSummary)
    if (!title || executiveSummary.length < 60) return null
    if ([...bannedGenericCopy, ...bannedBiographyCopy].some((phrase) => `${title}${executiveSummary}`.includes(phrase))) return null

    if (!isRecord(value.chartThesis)) return null
    const chartThesis = {
      pattern: normalizeText(value.chartThesis.pattern),
      dayMaster: normalizeText(value.chartThesis.dayMaster),
      keyMechanism: normalizeText(value.chartThesis.keyMechanism),
    }
    if (Object.values(chartThesis).some((item) => !item)) return null

    const sections = Array.isArray(value.sections)
      ? value.sections.flatMap((item): DestinyProfileSection[] => {
          if (!isRecord(item)) return []
          const section = {
            key: normalizeText(item.key),
            title: normalizeText(item.title),
            finding: normalizeText(item.finding),
            evidence: parseEvidence(item.evidence),
            userMeaning: normalizeText(item.userMeaning),
          }
          return section.key && section.title && section.finding && section.userMeaning && section.evidence.length
            ? [section]
            : []
        })
      : []
    const expectedKeys = topicInstructions[expectedTopic].keys
    if (expectedKeys.some((key) => !sections.some((section) => section.key === key))) return null

    const strengths = readTextArray(value.strengths)
    const challenges = readTextArray(value.challenges)
    const practicalGuidance = readTextArray(value.practicalGuidance)
    if (strengths.length < 2 || challenges.length < 2 || practicalGuidance.length < 2) return null

    if (!isRecord(value.timing)) return null
    const timing = {
      scope: normalizeText(value.timing.scope),
      opportunities: readTextArray(value.timing.opportunities),
      pressures: readTextArray(value.timing.pressures),
      windows: readTextArray(value.timing.windows),
    }
    if (!timing.scope || (expectedTopic === 'fortune' && timing.windows.length < 1)) return null

    const knowledgeBasis = Array.isArray(value.knowledgeBasis)
      ? value.knowledgeBasis.flatMap((item) => {
          if (!isRecord(item)) return []
          const titleValue = normalizeText(item.title)
          const application = normalizeText(item.application)
          return titleValue && application ? [{ title: titleValue, application }] : []
        })
      : []
    if (!knowledgeBasis.length) return null

    if (!isRecord(value.confidence)) return null
    const level = value.confidence.level
    if (level !== '偏强' && level !== '中等' && level !== '需观察') return null
    const confidence: DestinyProfileReport['confidence'] = {
      level,
      reason: normalizeText(value.confidence.reason),
    }
    const boundary = normalizeText(value.boundary)
    if (!confidence.reason || !boundary) return null

    const evidenceSignals = new Set(sections.flatMap((section) => section.evidence.map((item) => item.signal)))
    if (evidenceSignals.size < 3) return null

    return {
      schemaVersion: DESTINY_PROFILE_PROMPT_VERSION,
      topic: expectedTopic,
      title,
      executiveSummary,
      chartThesis,
      sections,
      strengths,
      challenges,
      practicalGuidance,
      timing,
      knowledgeBasis,
      confidence,
      boundary,
    }
  } catch {
    return null
  }
}

export type BuildDestinyProfilePromptInput = {
  topic: DestinyProfileTopic
  subjectName: string
  question: string
  birthFacts: string[]
  divinationData: unknown
  programSignals: string[]
}

export const buildDestinyProfileReportPrompt = ({
  topic,
  subjectName,
  question,
  birthFacts,
  divinationData,
  programSignals,
}: BuildDestinyProfilePromptInput): string => {
  const spec = topicInstructions[topic]
  const chartJson = JSON.stringify(omitBlankBaziDecorFields(divinationData), null, 2)
  const knowledgeContext = buildBaziKnowledgePromptContext(divinationData)

  return `你是 AI Destiny OS 的八字命理分析师。你的任务不是提供通用心理安慰，也不是回答一次性的“问事咨询”，而是根据程序已经计算好的命盘，生成可长期保存和在产品页面展示的「${spec.label}档案」。

【产品原则】
1. 程序排盘是唯一事实源。你不能重算、修改或补造四柱、十神、藏干、十二长生、大运、流年、冲合刑害。
2. 先引用具体盘面信号，再解释命理含义，最后翻译成用户能理解的长期倾向。每个 section 至少两条 evidence。
3. 这不是泛化决策建议。禁止出现“再谈加减码”“已有线索足以做初步判断”“先做可撤回的小范围验证”等通用咨询模板话术。
4. 禁止使用 7 天、30 天、90 天行动模板。本命类只谈长期结构；流年类只能使用程序 JSON 中真实存在的大运、流年或流月窗口。
5. 不得使用人物后来的人生经历、职业、成就或婚姻事实反推命盘。禁止出现“相对论、诺贝尔、专利局、物理学家、奇迹年”等传记信息。
6. 结论必须有差异：事业、财富、情感、家庭不能只把同一句话替换名词。
7. 不得写绝对吉凶、寿命、疾病、投资收益或命定事件。明确这是传统文化解释与自我观察工具。
8. 使用第二人称直接面向用户写作，不要写成系统提示、开发说明或案例复盘说明。

【本次主题】${spec.label}
【主题要求】${spec.focus}
【必须严格输出的 section.key】${spec.keys.join('、')}
【用户问题】${question}
【档案姓名】${subjectName}
【出生事实】${birthFacts.join('；')}
【程序摘要信号】${programSignals.join('；')}

【确定性命盘 JSON】
${chartJson}

【项目审核知识上下文】
${knowledgeContext}

只输出严格 JSON，不要 Markdown、代码围栏或额外解释。字段不可增删：
{
  "schemaVersion": "${DESTINY_PROFILE_PROMPT_VERSION}",
  "topic": "${topic}",
  "title": "面向用户的 12-24 字命理标题，不得照抄问题",
  "executiveSummary": "120-200 字，综合至少三项具体盘面证据的主题结论",
  "chartThesis": {
    "pattern": "命局核心结构及其形成原因",
    "dayMaster": "日主强弱及其依据，说明启发式边界",
    "keyMechanism": "本主题最关键的五行或十神作用机制"
  },
  "sections": [
    {
      "key": "必须来自指定 key",
      "title": "用户可读标题",
      "finding": "60-120 字主题判断",
      "evidence": [
        { "signal": "直接引用程序盘面字段或关系", "interpretation": "它为什么支撑该判断" },
        { "signal": "另一条独立程序盘面字段或关系", "interpretation": "它与第一条如何共同作用" }
      ],
      "userMeaning": "30-80 字现实含义，不写空泛行动口号"
    }
  ],
  "strengths": ["至少两条、每条有命理针对性"],
  "challenges": ["至少两条、每条有命理针对性"],
  "practicalGuidance": ["至少两条、与本主题和盘面直接相关"],
  "timing": {
    "scope": "长期本命结构或程序给出的流年范围",
    "opportunities": ["若非流年也可写长期有利条件"],
    "pressures": ["若非流年也可写长期失衡条件"],
    "windows": ["本命主题可为空；流年主题至少一条且必须来自程序数据"]
  },
  "knowledgeBasis": [
    { "title": "知识上下文中的中文主题名", "application": "该知识如何约束本次解释，不得伪造经典原文" }
  ],
  "confidence": { "level": "偏强 | 中等 | 需观察", "reason": "指出哪些是确定性事实，哪些仍是解释性判断" },
  "boundary": "传统文化解释与现实使用边界"
}`
}

export const generateDestinyProfileReport = async (
  input: BuildDestinyProfilePromptInput,
  generateText: (prompt: string) => Promise<string> = getStructuredTextAnalysis,
): Promise<DestinyProfileReport> => {
  const prompt = buildDestinyProfileReportPrompt(input)
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const repairInstruction = attempt === 0
      ? ''
      : '\n\n上一次输出未通过产品质量校验。请重新输出完整 JSON，逐项满足指定 section.key、证据数量、长度和禁用词要求。不要解释失败原因。'
    const raw = await generateText(`${prompt}${repairInstruction}`)
    const report = parseDestinyProfileReport(raw, input.topic)
    if (report) return report
  }
  throw new Error(`${topicInstructions[input.topic].label} DeepSeek 报告未通过专用结构与内容质量校验`)
}
