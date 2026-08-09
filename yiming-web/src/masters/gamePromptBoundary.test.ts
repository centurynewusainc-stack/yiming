import { describe, expect, it } from 'vitest'

import { getGamePrompt } from './prompts'
import {
  buildGameReadingBoundarySuffix,
  buildGameKnowledgePromptContext,
  buildGamePreferencePromptHints,
  buildBaziProgramPatternHint,
  buildLiuyaoProgramPatternHint,
  buildQimenProgramPatternHint,
  buildPalmistryBlankChartHint,
  buildZhougongBlankChartHint,
  buildLiuyaoBlankChartHint,
  buildQimenBlankChartHint,
  buildBaziBlankChartHint,
  buildBaziUnsetGuardianBuddhaHint,
  buildMasterAnalysisPrompt,
} from './service'
import { CONSULTATION_PREFS_STORAGE_KEY } from '../core/consultationPreferences'

const fakeMaster = {
  id: 'm1',
  name: '测试大师',
  description: '',
  avatar: '',
  prompt: '你是测试大师',
  style: 'professional',
} as const

const createLocalStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('game prompt knowledge + reading boundary', () => {
  it('injects structured knowledge context by game type', () => {
    expect(buildGameKnowledgePromptContext('liuyao', { movingLines: [2] })).toMatch(/知识|六爻|用神|应期/)
    expect(buildGameKnowledgePromptContext('liuyao', { movingLines: [2] })).toMatch(/解盘正文点明/)
    expect(buildGameKnowledgePromptContext('liuyao', { movingLines: [2] })).not.toMatch(/divinationBasis\.coreSignals 中用/)
    expect(buildGameKnowledgePromptContext('qimen', { escapeType: 'yang', bureauNumber: 3 })).toMatch(/知识|奇门|值使|用神/)
    expect(buildGameKnowledgePromptContext('bazi', { dayMaster: '甲' })).toMatch(/知识|八字|日主|十神/)
    expect(buildGameKnowledgePromptContext('zhougong', { keywords: ['考试'] })).toMatch(/知识|梦|意象/)
    expect(buildGameKnowledgePromptContext('palmistry', { lifeLine: '主线尚稳' })).toMatch(/知识|手相|掌纹/)
    expect(buildGameKnowledgePromptContext('liuyao', {})).toBe('')
    expect(buildGameKnowledgePromptContext('qimen', {})).toBe('')
    expect(buildGameKnowledgePromptContext('bazi', {})).toBe('')
    expect(buildGameKnowledgePromptContext('zhougong', {})).toBe('')
    expect(buildGameKnowledgePromptContext('palmistry', {})).toBe('')
    expect(buildGameKnowledgePromptContext('lifekline', {})).toBe('')
  })

  it('constrains palmistry/zhougong game prompts when chart shells are blank', () => {
    expect(buildPalmistryBlankChartHint({})).toMatch(/禁止编造生命线/)
    expect(buildPalmistryBlankChartHint({ lifeLine: '主线尚稳' })).toBe('')
    expect(buildZhougongBlankChartHint({ fortune: 'neutral' })).toMatch(/禁止编造核心意象/)
    expect(buildZhougongBlankChartHint({ keywords: ['考试'] })).toBe('')
  })

  it('constrains liuyao/qimen/bazi game prompts when chart shells are blank', () => {
    expect(buildLiuyaoBlankChartHint({})).toMatch(/禁止编造本卦/)
    expect(
      buildLiuyaoBlankChartHint({
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      }),
    ).toBe('')
    expect(buildQimenBlankChartHint({})).toMatch(/禁止编造局数/)
    expect(buildQimenBlankChartHint({ escapeType: 'yang', bureauNumber: 3 })).toBe('')
    expect(buildBaziBlankChartHint({})).toMatch(/禁止编造四柱/)
    expect(
      buildBaziBlankChartHint({
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      }),
    ).toMatch(/八字盘尚未生成/)
    expect(
      buildBaziBlankChartHint({
        fourPillars: { year: '甲子', month: '乙卯', day: '丙午', hour: '丁酉' },
      }),
    ).toBe('')
  })

  it('constrains bazi game prompts when guardianBuddha is unset', () => {
    expect(buildBaziUnsetGuardianBuddhaHint({})).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '' })).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '—' })).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ chartData: { guardianBuddha: '·' } })).toMatch(
      /禁止编造本命佛/,
    )
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '文殊菩萨' })).toBe('')
    expect(buildBaziUnsetGuardianBuddhaHint({ chartData: { guardianBuddha: '文殊菩萨' } })).toBe('')
  })

  it('omits nested blank bazi decor fields from game analysis prompt JSON', () => {
    const prompt = buildMasterAnalysisPrompt(
      fakeMaster,
      {
        dayMaster: '甲',
        guardianBuddha: '',
        personalityTraits: [],
        chartData: {
          guardianBuddha: '—',
          personalityTraits: ['···'],
          dayMaster: '甲',
        },
      },
      'bazi',
    )
    expect(prompt).toContain('禁止编造本命佛')
    expect(prompt).toContain('占卜数据：')
    expect(prompt).not.toMatch(/"guardianBuddha"\s*:/)
    expect(prompt).not.toMatch(/"personalityTraits"\s*:/)
    expect(prompt).toMatch(/"dayMaster"\s*:\s*"甲"/)
  })

  it('constrains bazi game prompts to program day-month clash/combine', () => {
    expect(buildBaziProgramPatternHint({})).toMatch(
      /禁止凭印象写日月\/日时\/年日\/月时\/年月\/年时六冲\/六合\/六害\/相刑\/半合或空亡/,
    )
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '子' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序日月六冲/)
    expect(
      buildBaziProgramPatternHint({
        pillars: { year: '甲子', month: '乙丑', day: '丙子', hour: '丁卯' },
      }),
    ).toMatch(/程序日月六合/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '己', branch: '丑' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序日月六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丁', branch: '卯' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序日月相刑/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '戌' },
          month: { stem: '甲', branch: '子' },
          day: { stem: '戊', branch: '申' },
          hour: { stem: '甲', branch: '戌' },
        },
      }),
    ).toMatch(/程序日月半合/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '子' },
        },
      }),
    ).toMatch(/程序日时六冲/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '己', branch: '丑' },
        },
      }),
    ).toMatch(/程序日时六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序年日六冲/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '己', branch: '丑' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序年日六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '丙', branch: '子' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '午' },
        },
      }),
    ).toMatch(/程序月时六冲/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '寅' },
          month: { stem: '己', branch: '丑' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '午' },
        },
      }),
    ).toMatch(/程序月时六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '午' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序年月六冲/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '己', branch: '未' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序年月六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '庚', branch: '午' },
        },
      }),
    ).toMatch(/程序年时六冲/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '辰' },
          hour: { stem: '己', branch: '未' },
        },
      }),
    ).toMatch(/程序年时六害/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '亥' },
          day: { stem: '甲', branch: '子' },
          hour: { stem: '庚', branch: '申' },
        },
      }),
    ).toMatch(/程序空亡/)
    expect(
      buildBaziProgramPatternHint({
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '子' },
          hour: { stem: '庚', branch: '酉' },
        },
      }),
    ).toMatch(/未检出日月\/日时\/年日\/月时\/年月\/年时六冲\/六合\/六害\/相刑\/半合或空亡/)

    const bazi = getGamePrompt('bazi', fakeMaster as never)
    expect(bazi).toMatch(
      /仅在程序检出时|日月\/日时\/年日\/月时\/年月\/年时六冲\/六合仅在程序|日月六冲\/六合仅在程序/,
    )
  })

  it('constrains liuyao game prompts to program world-response clash/combine', () => {
    expect(buildLiuyaoProgramPatternHint({})).toMatch(
      /禁止凭印象写世应六冲\/六合\/六害\/相刑、空亡、月破、日破、化进\/化退、日害、月害、日刑、月刑、三合或日\/月半合/,
    )
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '  '],
      }),
    ).toMatch(/有效纳甲地支/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '—'],
      }),
    ).toMatch(/有效纳甲地支/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        dayBranch: '—',
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '父母', yaoPositions: [1] },
      }),
    ).not.toMatch(/日害|日破|日刑/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
      }),
    ).toMatch(/程序世应六冲/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '丑', '申', '戌'],
      }),
    ).toMatch(/程序世应六合/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '未', '申', '戌'],
      }),
    ).toMatch(/程序世应六害/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '卯', '申', '戌'],
      }),
    ).toMatch(/程序世应相刑/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayGanZhi: '甲子',
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [6] },
      }),
    ).toMatch(/程序空亡/)
    expect(
      buildLiuyaoProgramPatternHint({
        monthBranch: '午',
        worldYao: 3,
        responseYao: 6,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序月破/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayBranch: '午',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序日破/)
    expect(
      buildLiuyaoProgramPatternHint({
        movingLines: [1],
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['亥', '寅', '辰', '午', '申', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
        changedRelations: [
          { yaoPosition: 1, originalBranch: '亥', changedBranch: '子', relation: '变爻比和' },
        ],
      }),
    ).toMatch(/程序化进/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayBranch: '申',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序日半合/)
    expect(
      buildLiuyaoProgramPatternHint({
        monthBranch: '申',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '丑', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序月半合/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayBranch: '未',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序日害/)
    expect(
      buildLiuyaoProgramPatternHint({
        monthBranch: '未',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['子', '寅', '辰', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序月害/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayBranch: '子',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序日刑/)
    expect(
      buildLiuyaoProgramPatternHint({
        monthBranch: '子',
        worldYao: 2,
        responseYao: 3,
        yaoBranches: ['卯', '寅', '酉', '午', '戌', '亥'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序月刑/)
    expect(
      buildLiuyaoProgramPatternHint({
        dayBranch: '申',
        monthBranch: '辰',
        worldYao: 2,
        responseYao: 5,
        yaoBranches: ['子', '丑', '卯', '午', '酉', '戌'],
        useGod: { relation: '妻财', yaoPositions: [1] },
      }),
    ).toMatch(/程序三合/)
    expect(
      buildLiuyaoProgramPatternHint({
        worldYao: 1,
        responseYao: 4,
        yaoBranches: ['子', '寅', '辰', '申', '戌', '午'],
      }),
    ).toMatch(/未检出世应六冲\/六合\/六害\/相刑、空亡、月破、日破、化进\/化退、日害、月害、日刑、月刑、三合或日\/月半合/)

    const liuyao = getGamePrompt('liuyao', fakeMaster as never)
    expect(liuyao).toMatch(/仅在程序检出时/)
  })

  it('constrains qimen game prompts to program fu/fan yin detection', () => {
    expect(buildQimenProgramPatternHint({})).toMatch(
      /禁止凭印象写伏吟\/反吟\/门迫\/星迫\/空亡、击刑或入墓/,
    )
    expect(
      buildQimenProgramPatternHint({
        palaces: [
          { position: 1, name: '坎', heavenStem: '丙', earthStem: '甲', isCenter: false },
          { position: 9, name: '离', heavenStem: '甲', earthStem: '庚', isCenter: false },
        ],
      }),
    ).toMatch(/程序反吟/)
    expect(
      buildQimenProgramPatternHint({
        palaces: [{ position: 4, name: '巽', heavenStem: '庚', earthStem: '庚', isCenter: false }],
      }),
    ).toMatch(/程序伏吟/)
    expect(
      buildQimenProgramPatternHint({
        dutyDoor: '杜门',
        zhiShiPalace: 8,
        palaces: [{ position: 8, name: '艮', door: '杜门', heavenStem: '乙', earthStem: '丙', isCenter: false }],
      }),
    ).toMatch(/程序门迫/)
    expect(
      buildQimenProgramPatternHint({
        dutyChief: '天英',
        zhiFuPalace: 6,
        palaces: [{ position: 6, name: '乾', star: '天英', heavenStem: '乙', earthStem: '丙', isCenter: false }],
      }),
    ).toMatch(/程序星迫/)
    expect(
      buildQimenProgramPatternHint({
        xunShou: '甲子',
        hour: '甲戌',
        palaces: [{ position: 1, name: '坎', door: '休门', star: '天蓬', heavenStem: '乙', earthStem: '丙', isCenter: false }],
      }),
    ).toMatch(/程序空亡/)
    expect(
      buildQimenProgramPatternHint({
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
      }),
    ).toMatch(/程序击刑/)
    expect(
      buildQimenProgramPatternHint({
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
      }),
    ).toMatch(/程序入墓/)
    expect(
      buildQimenProgramPatternHint({
        palaces: [{ position: 1, name: '坎', door: '休门', star: '天蓬', heavenStem: '乙', earthStem: '丙', isCenter: false }],
      }),
    ).toMatch(/未检出伏吟\/反吟\/门迫\/星迫\/空亡、击刑或入墓/)

    const qimen = getGamePrompt('qimen', fakeMaster as never)
    expect(qimen).toMatch(/仅在程序检出时/)
    expect(qimen).not.toMatch(/反吟伏吟等$/)
  })

  it('softens terrorizing copy in five-method templates', () => {
    const liuyao = getGamePrompt('liuyao', fakeMaster as never)
    expect(liuyao).toMatch(/节奏判断|可观察/)
    expect(liuyao).not.toMatch(/成功率70%/)
    expect(liuyao).not.toMatch(/改运方法/)

    const zhougong = getGamePrompt('zhougong', fakeMaster as never)
    expect(zhougong).toMatch(/情绪底色|象征提醒/)
    expect(zhougong).toMatch(/禁止「此梦主吉/)
    expect(zhougong).toMatch(/禁止「此梦主吉\/主凶」「吉利程度80%」式恐吓断语/)

    expect(buildGameReadingBoundarySuffix('liuyao')).toMatch(/不是吉凶宣判/)
    expect(buildGameReadingBoundarySuffix('liuyao')).toMatch(/六爻阅读边界/)
    expect(buildGameReadingBoundarySuffix('zhougong')).toMatch(/不是预言/)
    expect(buildGameReadingBoundarySuffix('palmistry')).toMatch(/不是医疗诊断/)
    expect(buildGameReadingBoundarySuffix('lifekline')).toBe('')

    const palmistry = getGamePrompt('palmistry', fakeMaster as never)
    expect(palmistry).toMatch(/节奏与边界提醒|可执行调整/)
    expect(palmistry).not.toMatch(/整体运势75分/)
    expect(palmistry).not.toMatch(/财运指数80%/)
    expect(palmistry).not.toMatch(/开运调理/)
    expect(palmistry).toMatch(/禁止用运势评分、成功概率、财运指数/)
  })

  it('injects preferredStyle and category action hints for games', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })
    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredStyle: 'gentle',
        focusAreas: [],
        lastCategory: 'career',
        lastMethod: 'liuyao',
      }),
    )

    const hints = buildGamePreferencePromptHints('liuyao', { question: '这次跳槽合适吗' })
    expect(hints).toMatch(/温和安抚/)
    expect(hints).toMatch(/议题类别/)
    expect(hints).toMatch(/行动建议对齐议题/)
  })

  it('ignores punctuation-only game questions when inferring preference category', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })
    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredStyle: 'professional',
        focusAreas: [],
        lastCategory: 'career',
        lastMethod: 'liuyao',
      }),
    )

    const hints = buildGamePreferencePromptHints('liuyao', { question: '————' })
    expect(hints).toMatch(/综合运势|fortune|议题/)
    expect(hints).not.toMatch(/跳槽|事业/)
  })

  it('keeps palmistry prompt category as fortune even when lastCategory is relationship', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })
    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredStyle: 'professional',
        focusAreas: [],
        lastCategory: 'relationship',
        lastMethod: 'liuyao',
      }),
    )

    const hints = buildGamePreferencePromptHints('palmistry', undefined, {
      lifeLine: '主线尚稳',
      headLine: '判断尚清',
      heartLine: '情绪边界需收',
      lineSummary: '主线可辨',
    })
    expect(hints).toMatch(/综合运势/)
    expect(hints).toMatch(/手相消歧提示/)
    expect(hints).not.toMatch(/感情关系/)
  })

  it('downgrades palmistry/zhougong preference hints when chart shells are blank', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })

    const palm = buildGamePreferencePromptHints('palmistry', undefined, {
      lineSummary: '   ',
      lifeLine: '',
      headLine: '—',
      heartLine: '',
    })
    expect(palm).toMatch(/主线信号尚不充分/)
    expect(palm).not.toMatch(/手相消歧提示/)

    const dream = buildGamePreferencePromptHints('zhougong', undefined, {
      keywords: [],
      categories: [],
      fortune: 'neutral',
    })
    expect(dream).toMatch(/梦象信号尚不充分/)
    expect(dream).not.toMatch(/解梦消歧提示/)

    const liuyao = buildGamePreferencePromptHints('liuyao', { question: '最近工作节奏很乱' }, {})
    expect(liuyao).toMatch(/勿编造用神消歧/)
    expect(liuyao).not.toMatch(/用神消歧提示/)
  })

  it('falls back to fortune for empty-question game prompts instead of lastCategory', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })
    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredStyle: 'professional',
        focusAreas: [],
        lastCategory: 'relationship',
        lastMethod: 'liuyao',
      }),
    )

    const hints = buildGamePreferencePromptHints('liuyao')
    expect(hints).toMatch(/综合运势/)
    expect(hints).not.toMatch(/感情关系/)
  })
})
