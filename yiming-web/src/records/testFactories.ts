import type { ConsultationDetailRecord } from './recordApi'
import type { ConsultationReport, ConsultationThread } from '../consultation/types'

export const createMinimalReport = (conclusion: string): ConsultationReport => ({
  summary: {
    title: '关系走势判断',
    conclusion,
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['用神：应爻（6爻）', '应期窗口：7天'],
    explanation: '程序用神取应爻，落在6爻。',
  },
  situation: {
    currentState: '现状',
    hiddenFactors: [],
    opportunity: '机会',
    obstacle: '阻碍',
  },
  riskWarnings: [],
  actionPlan: {
    immediate: [],
    shortTerm: [],
    avoid: [],
  },
  timeline: {
    sevenDays: '7天',
    thirtyDays: '30天',
    ninetyDays: '90天',
  },
  followUpSuggestions: [],
})

export const createMinimalThread = (overrides: Partial<ConsultationThread> = {}): ConsultationThread => ({
  id: 'thread-record',
  intake: {
    category: 'relationship',
    question: '我该主动联系吗？',
    background: '',
    focusAreas: [],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '',
    alternatives: [],
  },
  divinationData: {
    originalHexagram: { name: '乾为天' },
    changedHexagram: { name: '天风姤' },
    movingLines: [1],
    worldYao: 1,
    responseYao: 4,
    useGod: { relation: '应爻', yaoPositions: [6] },
  },
  freeReport: createMinimalReport('免费版结论：当前应先观察。'),
  fullReport: createMinimalReport('深度版结论：当前仍有牵连，但不宜直接推进。'),
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
})

export const createMinimalBackendDetailRecord = (overrides: Partial<ConsultationDetailRecord> = {}): ConsultationDetailRecord => ({
  threadId: 'thread-record',
  ownerId: 'anon_demo',
  method: 'liuyao',
  category: 'relationship',
  title: '后端标题',
  summary: '后端结论',
  isUnlocked: true,
  updatedAt: 2,
  createdAt: 1,
  detail: {
    verdict: {},
    resultCard: null,
    whyThisMatters: null,
    evidence: {},
    translation: {},
    actionLinks: [],
    timing: {},
    warnings: [],
  },
  ...overrides,
})
