import { describe, expect, it } from 'vitest'
import { buildSpecializedReportModel } from './specializedReport'
import * as specializedReport from './specializedReport'
import type { ConsultationReport, ConsultationThread } from './types'

const report: ConsultationReport = {
  summary: {
    title: '关系走势判断',
    conclusion: '当前更适合先观察对方反馈，再决定是否主动推进。',
    confidence: '中等',
  },
  divinationBasis: {
    method: 'liuyao',
    methodLabel: '六爻占问',
    coreSignals: ['世爻受制', '应爻不稳', '动爻提示延迟'],
    explanation: '当前卦象显示互动节奏偏慢，需要先看真实信号。',
  },
  situation: {
    currentState: '局势仍有回应空间，但推进阻力较大。',
    hiddenFactors: ['节奏反复'],
    opportunity: '用低压力方式重新建立联系。',
    obstacle: '急于求成会放大误判。',
  },
  riskWarnings: ['不要连续追问', '不要把短期沉默直接解读为拒绝'],
  actionPlan: {
    immediate: ['先停一停，观察三天内反馈', '只发一次低压力消息'],
    shortTerm: ['根据回复质量决定下一步', '保留自己的节奏感'],
    avoid: ['情绪化追问'],
  },
  timeline: {
    sevenDays: '先看是否恢复基本互动。',
    thirtyDays: '再判断是否有继续推进的空间。',
    ninetyDays: '九十天内看是否适合继续投入。',
  },
  followUpSuggestions: ['对方最近真实压力点是什么？'],
}

const thread = {
  id: 'thread-liuyao',
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
  },
  divinationData: {
    originalHexagram: { name: '乾为天' },
    changedHexagram: { name: '天风姤' },
    movingLines: [1, 4],
    worldYao: 3,
    responseYao: 6,
  },
} as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>

describe('buildSpecializedReportModel', () => {
  it('builds a fixed skeleton for liuyao reports', () => {
    const model = buildSpecializedReportModel(thread, report)

    expect(model).toEqual(
      expect.objectContaining({
        method: 'liuyao',
        verdict: expect.objectContaining({
          title: '当前判断',
          conclusion: report.summary.conclusion,
        }),
        resultCard: expect.objectContaining({
          title: '六爻卦象结果',
          items: expect.arrayContaining([
            expect.objectContaining({
              label: '本卦',
              value: '乾为天',
            }),
            expect.objectContaining({
              label: '变卦',
              value: '天风姤',
            }),
          ]),
        }),
        whyThisMatters: expect.objectContaining({
          title: '为什么这样看',
          summary: expect.any(String),
        }),
        timing: expect.objectContaining({
          title: '为什么先看这个时间窗口',
        }),
      }),
    )
    expect(model.whyThisMatters?.summary.trim()).not.toBe('')
  })

  it('surfaces liuyao world-response 六冲 in specialized report', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-clash',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          worldYao: 1,
          responseYao: 4,
          yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['世应六冲：世子应午', '用神：妻财'],
          explanation: '程序世应六冲。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '世应六冲')).toBe(true)
    expect(model.translation?.text).toContain('六冲')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序世应六冲'))).toBe(true)
  })

  it('does not treat empty sixRelations/sixSpirits as liuyao program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-empty-six',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          sixRelations: [],
          sixSpirits: [],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['六亲：世官鬼', '六神：初爻青龙', '用神：官鬼'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '六亲' || item.label === '六神')).toBe(
      false,
    )
    expect(model.translation?.text ?? '').not.toMatch(/六亲待补|六神待补/)
  })

  it('omits blank sixRelations/sixSpirits shells from liuyao result card labels', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-mixed-blank-six',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['', '   ', '父母', '', '', ''],
          sixSpirits: ['', '朱雀', '  ', '', '', ''],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['世爻受制', '应爻不稳'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.find((item) => item.label === '六亲')?.value).toBe('三爻父母')
    expect(model.resultCard?.items?.find((item) => item.label === '六神')?.value).toBe('二爻朱雀')
    expect(model.resultCard?.items?.find((item) => item.label === '世爻')?.value).toBe('三爻持世·父母')
    expect(model.resultCard?.items?.find((item) => item.label === '应爻')?.value).toBe('上爻为应')
  })

  it('does not treat blank sixRelations/sixSpirits shells as liuyao program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-blank-six',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['', '   ', ''],
          sixSpirits: [''],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['六亲：程序已标定', '六神：程序已标定'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '六亲' || item.label === '六神')).toBe(
      false,
    )
    expect(model.translation?.text ?? '').not.toMatch(/程序已标定|六亲待补|六神待补/)
  })

  it('does not treat blank changedRelations/movingRelations shells as liuyao program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-empty-relations',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          useGod: { relation: '官鬼', yaoPositions: [3] },
          changedRelations: [{}],
          movingRelations: [{ relation: '   ' }],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['变爻：变爻回头克', '动爻日辰：日辰克动爻'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '动变关系' || item.label === '变爻关系')).toBe(
      false,
    )
    expect(model.translation?.text ?? '').not.toMatch(/变爻回头|日辰克动爻|动变/)
  })

  it('does not treat blank yingQi primaryWindow as liuyao program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-empty-yingqi',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          useGod: { relation: '官鬼', yaoPositions: [3] },
          yingQi: {
            method: 'yingqi-hint-v1',
            primaryWindow: '',
            reasons: ['不应落盘的空窗'],
          },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['用神：官鬼（3爻）', '应期窗口：7天', '世爻受制'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '应期窗口')).toBe(false)
    expect(model.translation?.text ?? '').not.toMatch(/应期窗口|观察窗口/)
    expect(model.whyThisMatters?.reasons?.some((reason) => reason.includes('程序应期'))).toBe(false)
  })

  it('surfaces liuyao world-response 六害 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-world-hai',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          worldYao: 1,
          responseYao: 4,
          yaoBranches: ['子', '寅', '辰', '未', '申', '戌'],
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['世应六害：世子应未', '用神：妻财'],
          explanation: '程序世应六害。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '世应六害')).toBe(true)
    expect(model.translation?.text).toContain('暗耗牵制')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序世应六害'))).toBe(true)
  })

  it('surfaces liuyao world-response 相刑 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-world-xing',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          worldYao: 1,
          responseYao: 4,
          yaoBranches: ['子', '寅', '辰', '卯', '申', '戌'],
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['世应相刑：世子应卯', '用神：妻财'],
          explanation: '程序世应相刑。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '世应相刑')).toBe(true)
    expect(model.translation?.text).toContain('别扭耗力')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序世应相刑'))).toBe(true)
  })

  it('surfaces liuyao month-po in specialized report', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-month-po',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          monthBranch: '午',
          worldYao: 3,
          responseYao: 6,
          yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['月破：用神1爻子逢月午冲', '用神：妻财'],
          explanation: '程序月破象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '月破提示')).toBe(true)
    expect(model.translation?.text).toContain('月建')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序月破'))).toBe(true)
  })

  it('surfaces liuyao day-po in specialized report', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-day-po',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          dayBranch: '午',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['日破：用神1爻子逢日午冲', '用神：妻财'],
          explanation: '程序日破象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '日破提示')).toBe(true)
    expect(model.translation?.text).toContain('日辰')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序日破'))).toBe(true)
  })

  it('surfaces liuyao 化进 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-hua',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['亥', '寅', '辰', '午', '申', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
          changedRelations: [
            {
              yaoPosition: 1,
              originalBranch: '亥',
              changedBranch: '子',
              relation: '变爻比和',
            },
          ],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['化进：用神1爻亥→子', '用神：妻财'],
          explanation: '程序化进象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '化进提示')).toBe(true)
    expect(model.translation?.text).toContain('趋势偏增强')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序化进'))).toBe(true)
  })

  it('surfaces liuyao 日半合 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-banhe',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          dayBranch: '申',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['日半合：用神1爻子逢日申半合', '用神：妻财'],
          explanation: '程序日半合象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '日半合提示')).toBe(true)
    expect(model.translation?.text).toContain('半合呼应')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序日半合'))).toBe(true)
  })

  it('surfaces liuyao 月半合 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-month-banhe',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          monthBranch: '申',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['月半合：用神1爻子逢月申半合', '用神：妻财'],
          explanation: '程序月半合象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '月半合提示')).toBe(true)
    expect(model.translation?.text).toContain('半合呼应')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序月半合'))).toBe(true)
  })

  it('surfaces liuyao 月害 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-monthhai',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          monthBranch: '未',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['月害：用神1爻子逢月未害', '用神：妻财'],
          explanation: '程序月害象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '月害提示')).toBe(true)
    expect(model.translation?.text).toContain('暗耗牵制')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序月害'))).toBe(true)
  })

  it('surfaces liuyao 日害 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-dayhai',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          dayBranch: '未',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['日害：用神1爻子逢日未害', '用神：妻财'],
          explanation: '程序日害象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '日害提示')).toBe(true)
    expect(model.translation?.text).toContain('暗耗牵制')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序日害'))).toBe(true)
  })

  it('surfaces liuyao 日刑 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-dayxing',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          dayBranch: '子',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['日刑：用神1爻卯逢日子刑', '用神：妻财'],
          explanation: '程序日刑象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '日刑提示')).toBe(true)
    expect(model.translation?.text).toContain('别扭耗力')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序日刑'))).toBe(true)
  })

  it('surfaces liuyao 月刑 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-monthxing',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          monthBranch: '子',
          worldYao: 2,
          responseYao: 3,
          yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['月刑：用神1爻卯逢月子刑', '用神：妻财'],
          explanation: '程序月刑象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '月刑提示')).toBe(true)
    expect(model.translation?.text).toContain('别扭耗力')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序月刑'))).toBe(true)
  })

  it('surfaces liuyao 三合 on specialized result card', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-liuyao-sanhe',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1],
          dayBranch: '申',
          monthBranch: '辰',
          worldYao: 2,
          responseYao: 5,
          yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
          useGod: { relation: '妻财', yaoPositions: [1] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'liuyao',
          methodLabel: '六爻占问',
          coreSignals: ['三合：用神1爻子·日申·月辰成水局', '用神：妻财'],
          explanation: '程序三合象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '三合提示')).toBe(true)
    expect(model.translation?.text).toContain('成局呼应')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序三合'))).toBe(true)
  })

  it('builds a balanced specialized skeleton for bazi reports', () => {
    const baziReport: ConsultationReport = {
      ...report,
      summary: {
        title: '长期方向判断',
        conclusion: '当前更适合稳步积累，再逐步扩大投入。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
        explanation: '命理重心在于先稳住根基，再看阶段节奏。',
      },
      situation: {
        currentState: '当前处于积累与校准方向的阶段。',
        hiddenFactors: ['资源分配尚未稳定'],
        opportunity: '适合把已有优势固化成稳定路径。',
        obstacle: '过早激进扩张会放大负担。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试用八字推荐',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          tenGods: {
            dayMaster: '丙',
            byPillar: { year: '偏印', month: '正印', day: '比肩', hour: '劫财' },
            summary: ['偏印', '正印', '劫财'],
          },
          dayMasterStrength: {
            label: '偏弱',
            score: -2,
            method: 'heuristic-v1',
            evidence: ['月令克制日主', '日主在地支未见通根'],
          },
          hiddenStems: {
            byPillar: {
              year: ['癸'],
              month: ['乙'],
              day: ['丁', '己'],
              hour: ['辛'],
            },
          },
          dayMasterRoots: {
            dayMaster: '丙',
            rootedPillars: [],
            hasRoot: false,
          },
          twelveStages: {
            dayMaster: '丙',
            byPillar: { year: '长生', month: '帝旺', day: '临官', hour: '衰' },
          },
          naYin: {
            byPillar: { year: '海中金', month: '大溪水', day: '天河水', hour: '山下火' },
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      baziReport,
    )

    expect(model.method).toBe('bazi')
    expect(model.resultCard).not.toBeNull()
    expect(model.resultCard?.items.map((item) => item.label)).toEqual(
      expect.arrayContaining([
        '日主',
        '强弱依据',
        '月柱十神',
        '通根',
        '月令长生',
        '日柱纳音',
        '日支藏干',
        '十神概览',
        '五行重心',
        '命理重心',
        '当前阶段重点',
        '用神方向提示',
      ]),
    )
    expect(model.resultCard?.items.find((item) => item.label === '日主')?.value).toContain('偏弱')
    expect(model.resultCard?.items.find((item) => item.label === '月柱十神')?.value).toBe('正印')
    expect(model.resultCard?.items.find((item) => item.label === '通根')?.value).toContain('未见通根')
    expect(model.resultCard?.items.find((item) => item.label === '月令长生')?.value).toBe('帝旺')
    expect(model.resultCard?.items.find((item) => item.label === '日柱纳音')?.value).toBe('天河水')
    expect(model.translation.text).toMatch(/未见通根|虚浮/)
    expect(model.translation.text).toContain('十二长生')
    expect(model.translation.text).toContain('纳音')
    expect(model.translation.text).toContain('月柱十神为正印')
    expect(model.translation.text).toContain('家庭承托与支持系统')
    expect(model.actionLinks[1]?.plainLanguage).toContain('家庭承托与支持系统')
    expect(model.resultCard?.items.find((item) => item.label === '十神概览')?.value).toContain('正印')
    expect(model.whyThisMatters).toEqual(
      expect.objectContaining({
        title: '为什么这样看',
        summary: expect.any(String),
        reasons: expect.arrayContaining([
          expect.stringContaining('程序月柱十神为正印'),
          expect.stringContaining('程序启发式强弱证据'),
        ]),
      }),
    )
    expect(model.whyThisMatters?.summary.trim()).not.toBe('')
    expect(model.whyThisMatters?.reasons.length).toBeGreaterThanOrEqual(3)
    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]?.plainLanguage).toMatch(/程序强弱|承接力|阶段|节奏/)
    expect(model.actionLinks[1]?.plainLanguage).toMatch(/十神|正印|阶段|节奏/)
    expect(model.actionLinks[2]?.plainLanguage).toMatch(/阶段|节奏/)
    expect(model.translation.text).toMatch(/程序判为|偏弱/)
    expect(model.actionLinks.map((item) => item.plainLanguage).join(' ')).not.toContain('对方')
    expect(model.timing).toEqual(
      expect.objectContaining({
        summary: expect.any(String),
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
        windows: expect.arrayContaining([
          expect.objectContaining({ label: '7天' }),
          expect.objectContaining({ label: '30天' }),
          expect.objectContaining({ label: '90天' }),
        ]),
      }),
    )
    expect(model.timing.summary.trim()).not.toBe('')
    expect(model.timing.reasons).toHaveLength(3)
    expect(model.timing.reasons[0]).toMatch(/一件具体事项/)
  })

  it('does not enrich bazi specialized report when chart was skipped with stale fourPillars', () => {
    const skippedReport: ConsultationReport = {
      ...report,
      summary: {
        title: '最近整体状态怎么样',
        conclusion: '八字盘尚未生成：请先补全性别与公历出生日期，再重新咨询以获得确定性排盘。',
        confidence: '需观察',
      },
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['出生信息：待补全', '问题背景', '当前时间信息'],
        explanation: '本次选择了八字命盘，但出生信息不完整或格式无效，暂不生成八字盘。补全出生信息后，程序会重新生成确定性四柱与派生信号。',
      },
      situation: {
        currentState: '当前缺少可用八字盘面，先把出生信息补齐。',
        hiddenFactors: ['性别或公历出生日期尚未齐备'],
        opportunity: '去「我的命理档案」或咨询入口补全出生信息后重问一次。',
        obstacle: '在没有确定性四柱前，不宜把八字结论当作主依据。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-skipped',
        intake: {
          category: 'fortune',
          question: '最近整体状态怎么样',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          tenGods: {
            byPillar: { year: '偏印', month: '正印', day: '比肩', hour: '劫财' },
            summary: ['正印'],
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      skippedReport,
    )

    expect(model.resultCard).toBeNull()
    expect(model.translation.text).not.toMatch(/日主|十神|通根|纳音|十二长生|程序判为/)
    expect(model.whyThisMatters).toBeNull()
    expect(model.evidence.items).toContain('出生信息：待补全')
    expect(model.verdict.conclusion).toContain('八字盘尚未生成')
  })

  it('does not treat empty tenGods shells as bazi program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-empty-tengods',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          tenGods: {
            byPillar: { year: '—', month: '·', day: '（）', hour: '—' },
            summary: ['·', '—'],
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['十神：月正官', '日主偏弱'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(
      model.resultCard?.items?.some((item) => item.label === '十神概览' || item.label === '月柱十神'),
    ).toBe(false)
    expect(model.whyThisMatters?.reasons?.some((reason) => reason.includes('可见十神'))).toBe(false)
  })

  it('omits blank tenGods pillar shells from bazi overview label', () => {
    const baziReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱', '木火偏旺'],
        explanation: '命理重心在于先稳住根基。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-blank-tengod-pillars',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          tenGods: {
            byPillar: { year: '正印', month: '   ', day: '比肩', hour: '' },
            summary: ['正印', '  '],
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      baziReport,
    )

    const overview = model.resultCard?.items?.find((item) => item.label === '十神概览')
    expect(overview?.value).toBe('年正印')
    expect(overview?.value).not.toMatch(/月\s*\//)
    expect(model.resultCard?.items?.some((item) => item.label === '月柱十神')).toBe(false)
  })

  it('does not treat empty twelveStages shells as bazi program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-empty-stages',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          twelveStages: {
            dayMaster: '—',
            byPillar: { year: '·', month: '   ', day: '（）', hour: '—' },
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '月令长生')).toBe(false)
    expect(model.translation?.text).not.toMatch(/月令十二长生/)
  })

  it('does not treat empty dayMasterStrength shells as bazi program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-empty-strength',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          dayMasterStrength: {
            label: '   ',
            score: 0,
            method: 'heuristic-v1',
            evidence: [''],
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主：丙'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '强弱依据')).toBe(false)
    expect(model.translation?.text).not.toMatch(/程序判为|程序强弱/)
  })

  it('does not treat empty dayMasterRoots shells as bazi program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-empty-roots',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          dayMasterRoots: { hasRoot: false },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主：丙'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '通根')).toBe(false)
    expect(model.translation?.text).not.toMatch(/通根证据|未见通根/)
  })

  it('does not treat empty naYin shells as bazi program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-empty-nayin',
        intake: {
          category: 'family',
          question: '家里支持系统怎么看',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          name: '用户',
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
          naYin: {
            byPillar: { year: '—', month: '·', day: '（）', hour: '—' },
          },
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主：丙'],
          explanation: '程序摘要。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '日柱纳音')).toBe(false)
    expect(model.translation?.text).not.toMatch(/日柱纳音/)
  })

  it('does not treat empty qimen usefulGod shells as program signals', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-empty-useful-god',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          usefulGod: {
            method: 'qimen-useful-god-v1',
            relationHint: '   ',
            palacePosition: 6,
            direction: '西北',
            note: '空白壳',
          },
          palaces: [
            {
              position: 6,
              name: '六宫（乾）',
              direction: '西北',
              earthStem: '壬',
              heavenStem: '壬',
              star: '天辅',
              door: '开门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先守后动'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
          explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
        },
      },
    )

    expect(model.resultCard?.items?.some((item) => item.label === '用神宫')).toBe(false)
    expect(model.translation?.text).not.toMatch(/程序用神宫/)
  })

  it('builds a balanced specialized skeleton for qimen reports', () => {
    const qimenReport: ConsultationReport = {
      ...report,
      summary: {
        title: '当前局势判断',
        conclusion: '当前更适合先试探，再决定是否扩大动作。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
        explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
      },
      situation: {
        currentState: '现在的机会窗口已经出现，但还没到重仓推进的时候。',
        hiddenFactors: ['外部反馈仍在变化'],
        opportunity: '适合先做小范围试探。',
        obstacle: '过早压重会放大试错成本。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试用奇门推荐',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          usefulGod: {
            method: 'qimen-useful-god-v1',
            relationHint: '开门',
            palacePosition: 6,
            direction: '西北',
            note: '事业议题优先观察开门所在宫位',
          },
          palaces: [
            { position: 6, name: '六宫（乾）', direction: '西北', earthStem: '壬', heavenStem: '壬', star: '天辅', door: '开门', deity: '九天', isCenter: false },
          ],
          keyPoints: ['先守后动'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      qimenReport,
    )

    expect(model.method).toBe('qimen')
    expect(model.resultCard).not.toBeNull()
    expect(model.resultCard?.items.some((item) => item.label === '值使门' && item.value === '开门（1宫）')).toBe(true)
    expect(model.resultCard?.items.some((item) => item.label === '值符星' && item.value === '天辅（6宫）')).toBe(true)
    expect(model.resultCard?.items.some((item) => item.label === '伏吟提示')).toBe(true)
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('值使门开门落在1宫'))).toBe(true)
    expect(model.translation?.text).toContain('伏吟')
    expect(model.translation?.text).toContain('原地打转')
    expect(model.translation?.text).toMatch(/事业推进或综合开局入口/)
    expect(
      model.resultCard?.items.some(
        (item) => item.value.includes('乾') || item.value.includes('西北'),
      ),
    ).toBe(true)
    expect(model.whyThisMatters).toEqual(
      expect.objectContaining({
        summary: expect.any(String),
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
    expect(model.whyThisMatters?.summary.trim()).not.toBe('')
    expect(model.whyThisMatters?.reasons.length).toBeGreaterThan(0)
    expect(model.timing).toEqual(
      expect.objectContaining({
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
    expect(model.timing.summary.trim()).not.toBe('')
    expect(model.timing.reasons.length).toBeGreaterThan(0)
    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]?.plainLanguage).toContain('开门')
    expect(model.actionLinks[0]?.action).toContain('先守后动')
    expect(model.actionLinks[1]?.plainLanguage).toContain('天辅')
    expect(model.actionLinks[2]?.plainLanguage).toMatch(/乾|西北/)
  })

  it('trims padded qimen palace door shells before matching duty door', () => {
    const qimenReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势', '天辅入局'],
        explanation: '程序摘要。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-padded-door',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '  天辅  ',
          dutyDoor: ' 开门 ',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 1,
              name: ' 一宫（坎） ',
              direction: ' 北 ',
              earthStem: ' 癸 ',
              heavenStem: ' 壬 ',
              star: ' 天蓬 ',
              door: ' 开门 ',
              deity: ' 九天 ',
              isCenter: false,
            },
            {
              position: 6,
              name: '六宫（乾）',
              direction: '西北',
              earthStem: '壬',
              heavenStem: '壬',
              star: '天辅',
              door: '生门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: [' 先守后动 '],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      qimenReport,
    )

    expect(model.resultCard?.items.some((item) => item.label === '值使门' && item.value === '开门（1宫）')).toBe(
      true,
    )
    expect(model.resultCard?.items.some((item) => item.label === '值符星' && item.value === '天辅（6宫）')).toBe(
      true,
    )
    expect(model.resultCard?.items.find((item) => item.label === '关键落宫')?.value).toBe('六宫（乾） · 西北')
  })

  it('does not enrich qimen specialized report when palace door or star shells are blank', () => {
    const qimenReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势'],
        explanation: '程序摘要。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-blank-door-star',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 1,
              name: '一宫（坎）',
              direction: '北',
              earthStem: '癸',
              heavenStem: '壬',
              star: '   ',
              door: '  ',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先守后动'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      qimenReport,
    )

    expect(model.resultCard?.title).not.toBe('奇门局势重点')
  })

  it('does not enrich qimen specialized report when palace stem shells are blank', () => {
    const qimenReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'qimen',
        methodLabel: '奇门决策',
        coreSignals: ['开门得势'],
        explanation: '程序摘要。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-blank-stems',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 1,
              name: '一宫（坎）',
              direction: '北',
              earthStem: '  ',
              heavenStem: '   ',
              star: '天蓬',
              door: '开门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先守后动'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      qimenReport,
    )

    expect(model.resultCard?.title).not.toBe('奇门局势重点')
  })

  it('surfaces fan yin hint on qimen specialized reports', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-fanyin',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          zhiFuPalace: 9,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 1,
              name: '一宫（坎）',
              direction: '北',
              earthStem: '甲',
              heavenStem: '丙',
              star: '天蓬',
              door: '休门',
              deity: '值符',
              isCenter: false,
            },
            {
              position: 9,
              name: '九宫（离）',
              direction: '南',
              earthStem: '庚',
              heavenStem: '甲',
              star: '天英',
              door: '景门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先降压再试探'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['反吟：一宫（坎）地盘甲见九宫（离）天盘', '值使门：开门'],
          explanation: '程序反吟象。',
        },
      },
    )

    expect(model.resultCard?.items.some((item) => item.label === '反吟提示')).toBe(true)
    expect(model.translation?.text).toContain('反吟')
    expect(model.translation?.text).toContain('对冲拉扯')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序反吟'))).toBe(true)
  })

  it('surfaces qimen door pressure and star pressure in specialized report', () => {
    const modelDoor = buildSpecializedReportModel(
      {
        id: 'thread-qimen-door',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天心',
          dutyDoor: '杜门',
          zhiFuPalace: 6,
          zhiShiPalace: 8,
          palaces: [
            {
              position: 8,
              name: '八宫（艮）',
              direction: '东北',
              earthStem: '甲',
              heavenStem: '丙',
              star: '天任',
              door: '杜门',
              deity: '值符',
              isCenter: false,
            },
            {
              position: 6,
              name: '六宫（乾）',
              direction: '西北',
              earthStem: '庚',
              heavenStem: '壬',
              star: '天心',
              door: '开门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先放缓加压'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['门迫：杜门临八宫（艮）（木克土）', '值使门：杜门'],
          explanation: '程序门迫象。',
        },
      },
    )
    expect(modelDoor.resultCard?.items.some((item) => item.label === '门迫提示')).toBe(true)
    expect(modelDoor.translation?.text).toContain('门迫')
    expect(modelDoor.whyThisMatters?.reasons.some((reason) => reason.includes('程序门迫'))).toBe(true)

    const modelStar = buildSpecializedReportModel(
      {
        id: 'thread-qimen-star',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天英',
          dutyDoor: '开门',
          zhiFuPalace: 6,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 6,
              name: '六宫（乾）',
              direction: '西北',
              earthStem: '庚',
              heavenStem: '壬',
              star: '天英',
              door: '开门',
              deity: '九天',
              isCenter: false,
            },
          ],
          keyPoints: ['先换策略口'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['星迫：天英临六宫（乾）（火克金）', '值符星：天英'],
          explanation: '程序星迫象。',
        },
      },
    )
    expect(modelStar.resultCard?.items.some((item) => item.label === '星迫提示')).toBe(true)
    expect(modelStar.translation?.text).toContain('星迫')
    expect(modelStar.whyThisMatters?.reasons.some((reason) => reason.includes('程序星迫'))).toBe(true)

    const modelKong = buildSpecializedReportModel(
      {
        id: 'thread-qimen-kong',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天蓬',
          dutyDoor: '休门',
          xunShou: '甲子',
          hour: '甲戌',
          zhiFuPalace: 1,
          zhiShiPalace: 1,
          palaces: [
            {
              position: 1,
              name: '一宫（坎）',
              direction: '北',
              earthStem: '甲',
              heavenStem: '丙',
              star: '天蓬',
              door: '休门',
              deity: '值符',
              isCenter: false,
            },
          ],
          keyPoints: ['先验证'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['空亡：时支戌（甲子旬）', '值使门：休门'],
          explanation: '程序空亡象。',
        },
      },
    )
    expect(modelKong.resultCard?.items.some((item) => item.label === '空亡提示')).toBe(true)
    expect(modelKong.translation?.text).toContain('空亡')
    expect(modelKong.whyThisMatters?.reasons.some((reason) => reason.includes('程序空亡'))).toBe(true)
  })

  it('surfaces qimen 击刑 in specialized report', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-qimen-jixing',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天英',
          dutyDoor: '休门',
          zhiFuPalace: 3,
          zhiShiPalace: 3,
          palaces: [
            {
              position: 3,
              name: '震',
              direction: '东',
              earthStem: '甲',
              heavenStem: '戊',
              star: '天英',
              door: '休门',
              deity: '值符',
              isCenter: false,
            },
          ],
          keyPoints: ['先换入口'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['击刑：戊临震', '值使门：休门'],
          explanation: '程序击刑象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '击刑提示')).toBe(true)
    expect(model.translation?.text).toContain('击刑')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序击刑'))).toBe(true)
  })

  it('surfaces qimen 入墓 in specialized report', () => {
    const model = buildSpecializedReportModel(
      {
        id: 't-qimen-rumu',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天英',
          dutyDoor: '休门',
          zhiFuPalace: 2,
          zhiShiPalace: 2,
          palaces: [
            {
              position: 2,
              name: '坤',
              direction: '西南',
              earthStem: '丙',
              heavenStem: '甲',
              star: '天英',
              door: '休门',
              deity: '值符',
              isCenter: false,
            },
          ],
          keyPoints: ['先稳住'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['入墓：甲临坤', '值使门：休门'],
          explanation: '程序入墓象。',
        },
      },
    )
    expect(model.resultCard?.items.some((item) => item.label === '入墓提示')).toBe(true)
    expect(model.translation?.text).toContain('入墓')
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('程序入墓'))).toBe(true)
  })

  it('builds a balanced specialized skeleton for zhougong dream reports', () => {
    const dreamReport: ConsultationReport = {
      ...report,
      summary: {
        title: '梦境提醒判断',
        conclusion: '这类梦更像是未完成压力的提醒，而不是单纯的吉凶信号。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'zhougong',
        methodLabel: '周公解梦',
        coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
        explanation: '当前梦境重点在于反复意象和醒后残留感。',
      },
      situation: {
        currentState: '你最近可能在一件未处理完的事情上持续消耗。',
        hiddenFactors: ['压力还没有真正排解'],
        opportunity: '适合先面对最拖着你的那件现实事项。',
        obstacle: '如果继续回避，梦境和现实压力都可能反复出现。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-zhougong',
        intake: {
          category: 'relationship',
          question: '梦见前任是什么意思',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '我梦见自己一直在追一个人，却总是回到旧房子里。',
          keywords: ['追逐', '旧房子'],
          symbolism: ['未完成事项', '旧事牵动'],
          categories: [{ id: 'emotions', name: '感情姻缘', description: '情感类', keywords: ['恋爱'], color: '#FF69B4' }],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      dreamReport,
    )

    expect(model.method).toBe('zhougong')
    expect(model.resultCard).not.toBeNull()
    expect(model.translation?.text).toContain('象征提醒')
    expect(model.translation?.text).toContain('不是必然应验')
    expect(model.translation?.text).toContain('感情关系')
    expect(model.translation?.text).toContain('感情互动边界')
    expect(model.resultCard?.items.find((item) => item.label === '情绪底色')?.value).toContain('情绪')
    expect(model.resultCard?.items.map((item) => item.label)).toEqual(
      expect.arrayContaining(['梦境主题', '核心意象', '情绪底色', '传统解释重心', '当前提醒方向']),
    )
    expect(model.whyThisMatters).toEqual(
      expect.objectContaining({
        title: '为什么这样看',
        summary: expect.any(String),
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
    expect(model.timing).toEqual(
      expect.objectContaining({
        title: '为什么先看这个时间窗口',
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
  })

  it('falls back to a generic skeleton when palmistry source is malformed', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-palmistry-invalid',
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试用手相推荐',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '',
          lifeLine: '较长但中段杂纹增多',
          headLine: '较直但有干扰纹',
          heartLine: '起伏较明显',
          notes: [],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'palmistry',
          methodLabel: '手相分析',
          coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
          explanation: '当前手相重点在于主线状态和近期干扰纹。',
        },
      },
    )

    expect(model.method).toBe('palmistry')
    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('builds a balanced specialized skeleton for palmistry reports', () => {
    const palmistryReport: ConsultationReport = {
      ...report,
      summary: {
        title: '手相状态判断',
        conclusion: '当前更适合先稳住节奏，再减少情绪和判断上的额外消耗。',
        confidence: '中等',
      },
      divinationBasis: {
        method: 'palmistry',
        methodLabel: '手相分析',
        coreSignals: ['生命线较长', '智慧线中段杂纹增多', '感情线起伏明显'],
        explanation: '当前手相重点在于主线状态和近期干扰纹。',
      },
      situation: {
        currentState: '你当前的整体状态并未失稳，但情绪和判断容易被额外事务打断。',
        hiddenFactors: ['近期分心较多'],
        opportunity: '适合先把节奏收回来，再处理最重要的一件事。',
        obstacle: '如果继续同时拉太多事情，会放大消耗。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-palmistry',
        intake: {
          category: 'career',
          question: '最近工作状态怎么样',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试用手相推荐',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '三大主线整体可辨，但中段有干扰纹。',
          lifeLine: '较长但中段杂纹增多',
          headLine: '较直但有干扰纹',
          heartLine: '起伏较明显',
          notes: ['先稳住节奏', '减少分心'],
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      palmistryReport,
    )

    expect(model.method).toBe('palmistry')
    expect(model.resultCard).not.toBeNull()
    expect(model.translation?.text).toContain('事业发展')
    expect(model.translation?.text).toContain('智慧线专注')
    expect(model.resultCard?.items.map((item) => item.label)).toEqual(
      expect.arrayContaining(['掌纹整体状态', '生命线特征', '智慧线特征', '感情线特征', '当前提醒方向']),
    )
    expect(model.whyThisMatters).toEqual(
      expect.objectContaining({
        title: '为什么这样看',
        summary: expect.any(String),
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
    expect(model.timing).toEqual(
      expect.objectContaining({
        title: '为什么先看这个时间窗口',
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )
    expect(model.whyThisMatters?.summary.trim()).not.toBe('')
    expect(model.whyThisMatters?.reasons).toHaveLength(3)
    expect(model.actionLinks).toHaveLength(3)
    expect(model.actionLinks[0]?.plainLanguage).toContain('生命线')
    expect(model.actionLinks[1]?.plainLanguage).toContain('智慧线')
    expect(model.actionLinks[2]?.plainLanguage).toContain('感情线')
    expect(model.timing.summary.trim()).not.toBe('')
    expect(model.timing.reasons).toHaveLength(3)
    expect(model.timing.windows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: '7天' }),
        expect.objectContaining({ label: '30天' }),
        expect.objectContaining({ label: '90天' }),
      ]),
    )
  })

  it('does not treat blank zhougong dream shells as specialized program signals', () => {
    const dreamReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'zhougong',
        methodLabel: '周公解梦',
        coreSignals: ['核心意象：', '梦境主题：   ', '情绪底色：'],
        explanation: '程序梦象摘要。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-zhougong-blank-shells',
        intake: {
          category: 'dream',
          question: '梦到考试迟到',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '我梦见自己在考场里反复找座位。',
          keywords: ['考试', '迟到'],
          symbolism: ['未完成事项'],
          categories: [
            { id: 'career', name: '事业学业', description: 'x', keywords: ['考试'], color: '#4169E1' },
          ],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      dreamReport,
    )

    expect(model.evidence?.items ?? []).not.toEqual(
      expect.arrayContaining(['核心意象：', '梦境主题：   ', '情绪底色：']),
    )
    expect(model.actionLinks[0]?.evidence).toBe('考试')
    expect(model.actionLinks.map((link) => link.evidence)).not.toEqual(
      expect.arrayContaining(['核心意象：', '梦境主题：   ']),
    )
  })

  it('does not treat blank palmistry line shells as specialized program signals', () => {
    const palmistryReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'palmistry',
        methodLabel: '手相分析',
        coreSignals: ['掌纹整体：   ', '生命线：', '智慧线：  ', '感情线：'],
        explanation: '程序主线提醒。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-palmistry-blank-shells',
        intake: {
          category: 'fortune',
          question: '最近状态怎么调',
          background: '',
          focusAreas: [],
        },
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试用手相推荐',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '三大主线整体可辨，但中段有干扰纹。',
          lifeLine: '较长但中段杂纹增多',
          headLine: '较直但有干扰纹',
          heartLine: '起伏较明显',
          notes: ['先稳住节奏'],
        },
      } as Pick<ConsultationThread, 'id' | 'intake' | 'recommendation' | 'divinationData'>,
      palmistryReport,
    )

    expect(model.evidence?.items ?? []).not.toEqual(
      expect.arrayContaining(['掌纹整体：   ', '生命线：', '智慧线：  ', '感情线：']),
    )
    expect(model.actionLinks[0]?.evidence).toBe('较长但中段杂纹增多')
    expect(model.actionLinks.map((link) => link.evidence)).not.toEqual(
      expect.arrayContaining(['掌纹整体：   ', '生命线：']),
    )
  })

  it('falls back to a generic skeleton when zhougong keywords are empty', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-zhougong-sparse',
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '我梦见自己在一间旧房子里反复寻找出口。',
          keywords: [],
          symbolism: ['潜意识的神秘表达', '旧事牵动'],
          categories: [{ id: 'other', name: '其他类型', description: '其他类', keywords: ['模糊'], color: '#696969' }],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['旧房子', '找出口', '醒来后不安'],
          explanation: '当前梦境重点在于反复场景和醒后残留感。',
        },
      },
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when zhougong/palmistry fields are punctuation-only shells', () => {
    const dream = buildSpecializedReportModel(
      {
        id: 'thread-zhougong-punct',
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '—',
          keywords: ['·', '（）'],
          symbolism: ['—'],
          categories: [{ id: '—', name: '·', description: '—', keywords: ['·'], color: '#' }],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['核心意象：—'],
          explanation: '空壳。',
        },
      },
    )
    expect(dream.resultCard).toBeNull()
    expect(dream.whyThisMatters).toBeNull()

    const palm = buildSpecializedReportModel(
      {
        id: 'thread-palmistry-punct',
        recommendation: {
          method: 'palmistry',
          label: '手相分析',
          reason: '测试用手相推荐',
          alternatives: [],
        },
        divinationData: {
          lineSummary: '—',
          lifeLine: '·',
          headLine: '（）',
          heartLine: '—',
          notes: ['·'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'palmistry',
          methodLabel: '手相分析',
          coreSignals: ['生命线：—'],
          explanation: '空壳。',
        },
      },
    )
    expect(palm.resultCard).toBeNull()
    expect(palm.whyThisMatters).toBeNull()
  })

  it('uses plain-language wording for zhougong traditional focus', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-zhougong-plain',
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '我梦见自己一直回到旧房子里。',
          keywords: ['旧房子'],
          symbolism: ['天意的启示'],
          categories: [{ id: 'other', name: '其他类型', description: '其他类', keywords: ['模糊'], color: '#696969' }],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['旧房子', '反复返回', '醒后不安'],
          explanation: '当前梦境重点在于反复意象。',
        },
      },
    )

    const focusValue = model.resultCard?.items.find((item) => item.label === '传统解释重心')?.value ?? ''

    expect(focusValue).not.toContain('天意')
    expect(focusValue).not.toContain('神秘')
  })

  it('falls back to a generic skeleton when zhougong source is malformed', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-zhougong-invalid',
        recommendation: {
          method: 'zhougong',
          label: '周公解梦',
          reason: '测试用解梦推荐',
          alternatives: [],
        },
        divinationData: {
          dreamDescription: '',
          keywords: [],
          symbolism: [],
          categories: [],
          fortune: 'neutral',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'zhougong',
          methodLabel: '周公解梦',
          coreSignals: ['重复追逐', '旧房子', '醒来后焦虑未散'],
          explanation: '当前梦境重点在于反复意象和醒后残留感。',
        },
      },
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton for non-liuyao methods', () => {
    const model = buildSpecializedReportModel(
      {
        ...thread,
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试用替代推荐',
          alternatives: [],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          method: 'qimen',
          methodLabel: '奇门决策',
        },
      },
    )

    expect(model.method).toBe('qimen')
    expect(model.resultCard).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
    expect(model.whyThisMatters).toBeNull()
  })

  it('falls back to a generic skeleton when qimen source is malformed', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-invalid',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试用奇门推荐',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '天辅',
          dutyDoor: '开门',
          palaces: [
            { position: 6, name: '六宫（乾）', direction: '西北', earthStem: '庚', heavenStem: '壬', star: '天辅', deity: '九天', isCenter: false },
          ],
          keyPoints: ['先守后动'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
          explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
        },
      },
    )

    expect(model.method).toBe('qimen')
    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when qimen source only contains empty strings or empty arrays', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-qimen-empty',
        recommendation: {
          method: 'qimen',
          label: '奇门决策',
          reason: '测试用奇门推荐',
          alternatives: [],
        },
        divinationData: {
          dutyChief: '',
          dutyDoor: '   ',
          palaces: [],
          keyPoints: [],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'qimen',
          methodLabel: '奇门决策',
          coreSignals: ['开门得势', '天辅入局', '当前局势先守后动'],
          explanation: '当前局势重点在于先观察门象和时机，再决定推进节奏。',
        },
      },
    )

    expect(model.method).toBe('qimen')
    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when liuyao source has invalid line values', () => {
    const model = buildSpecializedReportModel(
      {
        ...thread,
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1, 7],
          worldYao: 3,
          responseYao: 6,
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      report,
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when liuyao hexagram/yingQi fields are punctuation-only', () => {
    const model = buildSpecializedReportModel(
      {
        ...thread,
        divinationData: {
          originalHexagram: { name: '—' },
          changedHexagram: { name: '·' },
          movingLines: [1],
          worldYao: 3,
          responseYao: 6,
          yingQi: { method: '—', primaryWindow: '·', reasons: ['（）'] },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      report,
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
  })

  it('falls back to a generic skeleton when bazi source is malformed', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-invalid',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试用八字推荐',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁' },
          },
          wuxingAnalysis: { 金: 1, 木: '2', 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
          explanation: '命理重心在于先稳住根基，再看阶段节奏。',
        },
      },
    )

    expect(model.method).toBe('bazi')
    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when bazi source is malformed', () => {
    const malformedBaziReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
        explanation: '命理重心在于先稳住根基，再看阶段节奏。',
      },
    }

    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-invalid',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试用八字推荐',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      malformedBaziReport,
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
    expect(model.actionLinks).not.toHaveLength(0)
  })

  it('glosses useGod relation into category-aware plain language', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-use-god',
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
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
          useGod: { relation: '妻财', yaoPositions: [4], rule: 'category-map-v1' },
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          coreSignals: ['用神：妻财（4爻）', '世爻受制', '应期窗口：7天'],
        },
      },
    )

    expect(model.translation?.text).toContain('妻财')
    expect(model.translation?.text).toMatch(/财运资源或感情互动/)
    expect(model.actionLinks[0]?.plainLanguage).toMatch(/财运资源或感情互动|妻财/)
  })

  it('attaches world/response six-relation labels when sixRelations exist', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-liuyao-six',
        recommendation: {
          method: 'liuyao',
          label: '六爻占问',
        },
        divinationData: {
          originalHexagram: { name: '乾为天' },
          changedHexagram: { name: '天风姤' },
          movingLines: [1, 4],
          worldYao: 3,
          responseYao: 6,
          sixRelations: ['父母', '兄弟', '官鬼', '妻财', '子孙', '父母'],
          sixSpirits: ['青龙', '玄武', '白虎', '螣蛇', '勾陈', '朱雀'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          ...report.divinationBasis,
          coreSignals: ['六亲：世官鬼·应父母', '六神：初爻青龙', '世爻受制'],
        },
      },
    )

    expect(model.resultCard?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: '世爻', value: '三爻持世·官鬼' }),
        expect.objectContaining({ label: '应爻', value: '上爻为应·父母' }),
      ]),
    )
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('六亲官鬼'))).toBe(true)
    expect(model.whyThisMatters?.reasons.some((reason) => reason.includes('六亲父母'))).toBe(true)
    expect(model.translation?.text).toContain('世爻官鬼')
    expect(model.translation?.text).toContain('初爻青龙')
  })

  it('reuses shared helper structure without changing liuyao section shape', () => {
    const model = buildSpecializedReportModel(thread, report)

    expect(model.resultCard).toEqual(
      expect.objectContaining({
        title: '六爻卦象结果',
        items: expect.arrayContaining([
          expect.objectContaining({ label: '本卦', value: '乾为天' }),
          expect.objectContaining({ label: '应爻', value: '上爻为应' }),
        ]),
      }),
    )

    expect(model.whyThisMatters).toEqual(
      expect.objectContaining({
        title: '为什么这样看',
        reasons: expect.arrayContaining([expect.any(String), expect.any(String), expect.any(String)]),
      }),
    )

    expect(model.timing).toEqual(
      expect.objectContaining({
        title: '为什么先看这个时间窗口',
        windows: expect.arrayContaining([
          expect.objectContaining({ label: '7 天' }),
          expect.objectContaining({ label: '30 天' }),
        ]),
      }),
    )
  })

  it('prefers program coreSignals in evidence and action links', () => {
    const model = buildSpecializedReportModel(thread, {
      ...report,
      divinationBasis: {
        ...report.divinationBasis,
        coreSignals: ['空话信号', '用神：应爻（6爻）', '应期窗口：7天'],
      },
    })

    expect(model.evidence.items[0]).toBe('用神：应爻（6爻）')
    expect(model.evidence.items[1]).toBe('应期窗口：7天')
    expect(model.actionLinks[0]?.evidence).toBe('用神：应爻（6爻）')
  })

  it('does not enrich liuyao specialized report when original hexagram name is blank', () => {
    const blankNameThread = {
      ...thread,
      divinationData: {
        ...(thread.divinationData as Record<string, unknown>),
        originalHexagram: { name: '   ' },
        changedHexagram: { name: '天风姤' },
        movingLines: [1],
        worldYao: 3,
        responseYao: 6,
      },
    }
    const model = buildSpecializedReportModel(blankNameThread, report)

    expect(model.resultCard?.title).not.toBe('六爻卦象结果')
    expect(model.resultCard?.items.some((item) => item.label === '本卦' && !item.value.trim())).toBeFalsy()
  })

  it('still enriches bazi specialized report when constellation shell is blank', () => {
    const baziReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱', '木火偏旺'],
        explanation: '命理重心在于先稳住根基。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-blank-constellation',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '   ',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      baziReport,
    )

    expect(model.resultCard?.title).toBe('八字命理重点')
    expect(model.resultCard?.items.some((item) => item.label === '日主')).toBe(true)
  })

  it('does not enrich bazi specialized report when zodiacAnimal shell is blank', () => {
    const baziReport: ConsultationReport = {
      ...report,
      divinationBasis: {
        method: 'bazi',
        methodLabel: '八字命盘',
        coreSignals: ['日主偏弱'],
        explanation: '命理重心在于先稳住根基。',
      },
    }
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-blank-zodiac',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '   ',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '酉' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
          dayMaster: '丙',
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      baziReport,
    )

    expect(model.resultCard?.title).not.toBe('八字命理重点')
  })

  it('does not enrich bazi specialized report when pillar stem or branch is blank', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-blank-pillar',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试用八字推荐',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '  ', branch: '午' },
            hour: { stem: '丁', branch: '亥' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['先立足，再扩张'],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
          explanation: '命理重心在于先稳住根基，再看阶段节奏。',
        },
      },
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('falls back to a generic skeleton when bazi keyPoints are blank or empty', () => {
    const model = buildSpecializedReportModel(
      {
        id: 'thread-bazi-blank-keypoints',
        recommendation: {
          method: 'bazi',
          label: '八字命盘',
          reason: '测试用八字推荐',
          alternatives: [],
        },
        divinationData: {
          gender: '男',
          zodiacAnimal: '虎',
          constellation: '金牛座',
          fourPillars: {
            year: { stem: '甲', branch: '子' },
            month: { stem: '乙', branch: '卯' },
            day: { stem: '丙', branch: '午' },
            hour: { stem: '丁', branch: '亥' },
          },
          wuxingAnalysis: { 金: 1, 木: 2, 水: 1, 火: 3, 土: 1 },
          keyPoints: ['   '],
        },
      } as Pick<ConsultationThread, 'id' | 'recommendation' | 'divinationData'>,
      {
        ...report,
        divinationBasis: {
          method: 'bazi',
          methodLabel: '八字命盘',
          coreSignals: ['日主偏弱', '木火偏旺', '当前阶段重在积累'],
          explanation: '命理重心在于先稳住根基，再看阶段节奏。',
        },
      },
    )

    expect(model.resultCard).toBeNull()
    expect(model.whyThisMatters).toBeNull()
    expect(model.timing.title).toBe('时间窗口')
  })

  it('does not show blank dayBranch or monthBranch shells on liuyao result card', () => {
    const model = buildSpecializedReportModel(
      {
        ...thread,
        divinationData: {
          ...(thread.divinationData as Record<string, unknown>),
          dayBranch: '   ',
          monthBranch: '  ',
          dayGanZhi: ' ',
        },
      },
      report,
    )

    expect(model.resultCard?.title).toBe('六爻卦象结果')
    expect(model.resultCard?.items.some((item) => item.label === '日辰')).toBe(false)
    expect(model.resultCard?.items.some((item) => item.label === '月建')).toBe(false)
  })

  it('recomputes specialized evidence from chart when full thread report only has blank shells', () => {
    const fullThread = {
      id: 'thread-liuyao-blank-shells',
      intake: {
        category: 'career' as const,
        question: '这次跳槽合适吗',
        background: '',
        focusAreas: [],
        urgency: 'medium' as const,
        preferredStyle: 'professional' as const,
      },
      recommendation: {
        method: 'liuyao' as const,
        label: '六爻占问',
        reason: '测事业',
        alternatives: [],
      },
      divinationData: {
        useGod: { relation: '官鬼', yaoPositions: [3] },
        yingQi: { method: 'yingqi-hint-v1', primaryWindow: '7天', reasons: ['用神爻发动'] },
        originalHexagram: { name: '水雷屯' },
      },
      freeReport: {
        ...report,
        divinationBasis: {
          method: 'liuyao' as const,
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
          explanation: '污染假说明',
        },
      },
      fullReport: {
        ...report,
        divinationBasis: {
          method: 'liuyao' as const,
          methodLabel: '六爻占问',
          coreSignals: ['伏吟：', '核心意象：', '知识依据：liuyao.yingqi-window'],
          explanation: '污染假说明',
        },
      },
      isUnlocked: true,
      followUpsRemaining: 1,
      messages: [],
      createdAt: 1,
      updatedAt: 1,
    } satisfies ConsultationThread

    const model = buildSpecializedReportModel(fullThread, fullThread.fullReport)

    expect(model.evidence.items.some((item) => item.includes('用神：官鬼'))).toBe(true)
    expect(model.evidence.items).not.toContain('伏吟：')
    expect(model.evidence.explanation).not.toContain('污染假说明')
  })

  it('replaces punctuation-only specialized report conclusion with safe fallback', () => {
    const model = buildSpecializedReportModel(thread, {
      ...report,
      summary: {
        ...report.summary,
        title: '—',
        conclusion: '···',
      },
    })

    expect(model.verdict.conclusion).toBe('当前摘要以程序盘面线索为主，完整结论解锁后查看。')
    expect(model.verdict.conclusion).not.toMatch(/^[—·]+$/)
  })

  it('keeps the specialized report entrypoint exporting the public builder', () => {
    expect(typeof specializedReport.buildSpecializedReportModel).toBe('function')
  })
})
