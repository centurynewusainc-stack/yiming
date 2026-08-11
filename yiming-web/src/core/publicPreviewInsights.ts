import { publicPreviewCase, type PublicSourceRef } from './publicPreviewCase'

export type PublicPreviewInsightTopic =
  | 'natal'
  | 'career'
  | 'wealth'
  | 'relationship'
  | 'family'
  | 'fortune'

export type PublicCaseInsight = Readonly<{
  topic: PublicPreviewInsightTopic
  title: string
  conclusion: string
  basisSignals: readonly string[]
  explanation: string
  timing?: string
  warnings: readonly string[]
  calculationVersion: string
  promptVersion: string
  modelId: string
  generatedAt: string
  reviewedAt: string
  sourceRefs: readonly PublicSourceRef[]
}>

const shared = {
  calculationVersion: publicPreviewCase.calculationVersion,
  promptVersion: 'public-case-interpretation-v1.0.0',
  modelId: 'deepseek-chat',
  generatedAt: '2026-08-10T12:00:00.000Z',
  reviewedAt: '2026-08-11T00:00:00.000Z',
  sourceRefs: publicPreviewCase.sourceRefs,
  warnings: Object.freeze([
    '这是历史人物的预生成文化研究案例，不构成现实决策依据。',
    '解读只说明程序信号的可能含义，不以人物后来成就反证算法。',
  ]),
} as const

export const PUBLIC_PREVIEW_INSIGHTS: readonly PublicCaseInsight[] = Object.freeze([
  {
    ...shared,
    topic: 'natal',
    title: '本命结构：先看出生时空，再谈性格倾向',
    conclusion: '程序盘面呈现丙火日主与春令木气背景；表达与行动倾向需要结合完整十神、强弱和星盘结构共同阅读。',
    basisSignals: Object.freeze(['四柱：己卯、丁卯、丙申、甲午', '日主：丙火', '出生时间：1879-03-14 11:30 LMT']),
    explanation: '这一页先陈列可复算的出生事实与盘面结构，再由审核快照把术语翻译成用户能理解的观察问题。',
  },
  {
    ...shared,
    topic: 'career',
    title: '职业观察：把创意、分析与长期专注放在同一条路径上',
    conclusion: '职业匹配应优先选择允许独立思考、复杂问题拆解与持续积累的环境，同时为协作和成果交付建立明确边界。',
    basisSignals: Object.freeze(['丙火日主', '卯月木气', '程序职业能力雷达与职业族群匹配']),
    explanation: '职业结论来自确定性盘面信号与项目职业目录的交叉映射，不使用人物生平作为输入。',
  },
  {
    ...shared,
    topic: 'wealth',
    title: '财富观察：以长期能力兑现代替短期结果承诺',
    conclusion: '这个案例更适合把财富理解为专业能力、资源协作和长期成果的兑现，而不是对收益时间或金额作确定预测。',
    basisSignals: Object.freeze(['日主：丙火', '日支：申', '财务主题只读取程序盘面结构']),
    explanation: '快照保留财富主题的命理语义边界，不给出投资、收益或风险承诺。',
  },
  {
    ...shared,
    topic: 'relationship',
    title: '关系观察：既保留独立空间，也让表达可以被理解',
    conclusion: '关系体验需要同时观察表达速度、情绪回应与边界需求；星座配对只描述互动倾向，不替代双方的真实沟通。',
    basisSignals: Object.freeze(['出生星图由经纬度与 LMT 换算结果计算', '双人配对使用双方太阳星座', '本命关系主题读取同一出生档案']),
    explanation: '单人趋势来自本命结构，双人匹配由页面上的两个星座选择即时计算，两者不会混写。',
  },
  {
    ...shared,
    topic: 'family',
    title: '家庭观察：把责任、距离与支持方式说清楚',
    conclusion: '家庭主题适合从责任分配、情感表达和个人空间三个维度复盘，不用盘面替任何家庭成员下结论。',
    basisSignals: Object.freeze(['同一四柱档案', '家庭主题结构化信号', '不读取私人家庭事件']),
    explanation: '公开案例没有私人生活记忆，因此只展示盘面层面的观察框架。',
  },
  {
    ...shared,
    topic: 'fortune',
    title: '2026 流年：在年度节奏中区分机会、负荷与选择',
    conclusion: '2026 年度页面把当前大运、丙午流年和分项程序评分并列展示；高分表示值得观察的节奏，不代表事件必然发生。',
    basisSignals: Object.freeze(['目标年份：2026 丙午', '当前大运由出生信息程序推算', '事业、财富、关系与健康分项由统一规则生成']),
    explanation: '流年数据由程序按出生档案和目标年份计算，AI 快照只解释已经生成的结构化信号。',
    timing: '以 2026 公历年度为展示窗口；月度和具体事件不在本次公开预览中。',
  },
])

export const getPublicPreviewInsight = (topic: PublicPreviewInsightTopic) => {
  const insight = PUBLIC_PREVIEW_INSIGHTS.find((item) => item.topic === topic)
  if (!insight) throw new Error(`公开案例主题不存在：${topic}`)
  return insight
}
