import { describe, expect, it } from 'vitest'

import { recommendMethod } from './methodRecommendation'
import type { ConsultationIntake, ConsultationMethod } from './types'

const makeIntake = (overrides: Partial<ConsultationIntake>): ConsultationIntake => ({
  category: 'fortune',
  question: '',
  background: '',
  focusAreas: [],
  ...overrides,
})

const alternativeMethods = (intake: ConsultationIntake): ConsultationMethod[] =>
  recommendMethod(intake).alternatives.map((alternative) => alternative.method)

describe('recommendMethod', () => {
  it('recommends liuyao for relationship recovery with a concrete relationship reason', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'relationship',
        question: '想知道和前任还有没有机会复合，对方会不会联系我',
      }),
    )

    expect(recommendation.method).toBe('liuyao')
    expect(recommendation.reason).toContain('感情关系')
    expect(recommendation.alternatives).toHaveLength(2)
    expect(recommendation.alternatives.map((alternative) => alternative.method)).toEqual(['qimen', 'bazi'])
    expect(recommendation.alternatives[0].reason).toContain('关系中的时机')
    expect(recommendation.alternatives[1].reason).toContain('长期缘分')
  })

  it('recommends bazi for long-term relationship patterns with complete birth info', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'relationship',
        question: '想看一生的长期亲密关系模式与相处课题',
        birthInfo: { gender: 'male', birthDate: '1879-03-14', birthTime: '11:30' },
      }),
    )

    expect(recommendation.method).toBe('bazi')
    expect(recommendation.reason).toContain('出生信息')
  })

  it('recommends qimen for career decisions with a career choice reason', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'career',
        question: '现在适合跳槽还是继续当前项目，需要做事业选择',
      }),
    )

    expect(recommendation.method).toBe('qimen')
    expect(recommendation.reason).toContain('事业发展')
    expect(recommendation.alternatives).toHaveLength(2)
    expect(recommendation.alternatives.map((alternative) => alternative.method)).toEqual(['liuyao', 'bazi'])
    expect(recommendation.alternatives[0].reason).toContain('短期结果')
    expect(recommendation.alternatives[1].reason).toContain('职业底盘')
  })

  it('prefers qimen over bazi for career decisions when birth info exists', () => {
    expect(
      recommendMethod(
        makeIntake({
          category: 'career',
          question: '现在适合跳槽还是继续当前项目，需要做事业选择',
          birthInfo: { gender: 'male', birthDate: '1990-05-01' },
        }),
      ).method,
    ).toBe('qimen')
  })

  it('prefers qimen over bazi for fortune decisions when birth info exists', () => {
    expect(
      recommendMethod(
        makeIntake({
          category: 'fortune',
          question: '现在适合跳槽还是留任，需要做事业选择',
          birthInfo: { gender: 'male', birthDate: '1990-05-01' },
        }),
      ).method,
    ).toBe('qimen')
  })

  it('recommends bazi for long-term questions with birth info', () => {
    const recommendation = recommendMethod(
      makeIntake({
        question: '想看未来几年人生长期方向和性格适合的路线',
        birthInfo: {
          gender: 'female',
          birthDate: '1992-08-18',
        },
      }),
    )

    expect(recommendation.method).toBe('bazi')
    expect(recommendation.reason).toContain('出生信息')
    expect(recommendation.alternatives).toHaveLength(1)
    expect(recommendation.alternatives[0].method).toBe('liuyao')
    expect(recommendation.alternatives[0].reason).toMatch(/短期结果|眼前这件事/)
  })

  it('does not recommend bazi when birth date exists without gender', () => {
    const recommendation = recommendMethod(
      makeIntake({
        question: '想看未来几年人生长期方向和性格适合的路线',
        birthInfo: { birthDate: '1992-08-18' },
      }),
    )

    expect(recommendation.method).not.toBe('bazi')
  })

  it('does not recommend bazi when birth date/time cannot chart', () => {
    expect(
      recommendMethod(
        makeIntake({
          category: 'fortune',
          question: '想看长期运势',
          birthInfo: { gender: 'female', birthDate: '1998-99-99' },
        }),
      ).method,
    ).not.toBe('bazi')

    expect(
      recommendMethod(
        makeIntake({
          category: 'fortune',
          question: '想看长期运势',
          birthInfo: { gender: 'female', birthDate: '1992-08-18', birthTime: '24:00' },
        }),
      ).method,
    ).not.toBe('bazi')
  })

  it('recommends zhougong for dreams with liuyao as the concrete event alternative', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'dream',
        question: '梦到旧同事来找我说话，这个梦是什么意思',
      }),
    )

    expect(recommendation.method).toBe('zhougong')
    expect(recommendation.reason).toContain('梦境解析')
    expect(recommendation.reason).toMatch(/情绪底色|象征提醒|而非预言/)
    expect(recommendation.alternatives).toHaveLength(1)
    expect(alternativeMethods(makeIntake({ category: 'dream', question: '梦到考试迟到' }))).toEqual(['liuyao'])
    expect(recommendation.alternatives[0].reason).toContain('具体事情走向')
  })

  it('biases default recommendation toward anonymous lastMethod habit', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'fortune',
        question: '最近整体状态怎么样，需要注意什么',
      }),
      { lastMethod: 'qimen' },
    )

    expect(recommendation.method).toBe('qimen')
    expect(recommendation.reason).toContain('延续你上次习惯')
    expect(recommendation.alternatives[0]?.method).toBe('liuyao')
  })

  it('does not let habit override strong relationship rules', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'relationship',
        question: '想知道和前任还有没有机会复合',
      }),
      { lastMethod: 'qimen' },
    )

    expect(recommendation.method).toBe('liuyao')
  })

  it('recommends liuyao for family with parents-focused reason', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'family',
        question: '家里沟通怎么推进更合适',
      }),
    )

    expect(recommendation.method).toBe('liuyao')
    expect(recommendation.reason).toContain('父母')
    expect(recommendation.alternatives.map((item) => item.method)).toEqual(['bazi', 'qimen'])
  })

  it('recommends liuyao for wealth with qimen timing alternative', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'wealth',
        question: '这笔收益机会现在适合跟进吗',
      }),
    )

    expect(recommendation.method).toBe('liuyao')
    expect(recommendation.reason).toContain('财富规划')
    expect(recommendation.reason).toContain('行动上优先：先定止损与观察窗')
    expect(recommendation.alternatives[0]?.method).toBe('qimen')
  })

  it('recommends bazi for long-term wealth patterns with complete birth info', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'wealth',
        question: '想看人生长期财富结构与资源配置模式',
        birthInfo: { gender: 'male', birthDate: '1879-03-14', birthTime: '11:30' },
      }),
    )

    expect(recommendation.method).toBe('bazi')
    expect(recommendation.reason).toContain('出生信息')
  })

  it('prefers qimen over liuyao for wealth timing decisions', () => {
    expect(
      recommendMethod(
        makeIntake({
          category: 'wealth',
          question: '这笔合作的出手时机和行动顺序怎么定',
        }),
      ).method,
    ).toBe('qimen')
  })

  it('prefers qimen for wealth partnership/business decisions', () => {
    expect(
      recommendMethod(
        makeIntake({
          category: 'wealth',
          question: '这笔合伙生意现在能不能做',
        }),
      ).method,
    ).toBe('qimen')
  })

  it('recommends bazi for fortune category when birth date is available', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'fortune',
        question: '最近整体状态怎么样，需要注意什么',
        birthInfo: { gender: 'male', birthDate: '1990-05-01' },
      }),
    )

    expect(recommendation.method).toBe('bazi')
    expect(recommendation.reason).toContain('综合运势')
    expect(recommendation.reason).toContain('行动上优先：先稳住阶段节奏，再谈加减码')
    expect(recommendation.alternatives.map((item) => item.method)).toEqual(['liuyao', 'qimen'])
  })

  it('lets long-term family questions with birth info prefer bazi over family liuyao default', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'family',
        question: '想看未来几年家庭角色和长期相处模式是否适合',
        birthInfo: { gender: 'female', birthDate: '1988-03-12' },
      }),
    )

    expect(recommendation.method).toBe('bazi')
    expect(recommendation.reason).toContain('出生信息')
    expect(recommendation.alternatives[0]?.method).toBe('liuyao')
  })

  it('does not habit-bias to bazi without chart-ready birth inputs', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'fortune',
        question: '最近整体状态怎么样',
      }),
      { lastMethod: 'bazi' },
    )

    expect(recommendation.method).not.toBe('bazi')
  })

  it('does not push bazi for relationship just because background has 性格 and birth info', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'relationship',
        question: '对方会不会回消息',
        background: '想了解对方性格',
        birthInfo: { birthDate: '1992-08-18' },
      }),
    )

    expect(recommendation.method).toBe('liuyao')
    expect(recommendation.reason).toContain('感情关系')
  })

  it('does not push relationship liuyao for career questions that only contain 喜欢', () => {
    const recommendation = recommendMethod(
      makeIntake({
        category: 'career',
        question: '喜不喜欢这份工作，要不要继续',
      }),
    )

    expect(recommendation.method).toBe('liuyao')
    expect(recommendation.reason).not.toContain('感情关系')
    expect(recommendation.reason).toMatch(/默认使用六爻|延续你上次习惯/)
  })

  it('ignores punctuation-only focus areas when matching recommendation keywords', () => {
    const withoutShells = recommendMethod(
      makeIntake({
        category: 'career',
        question: '最近工作节奏怎么样',
        focusAreas: ['————', '····'],
      }),
    )
    const withDecisionFocus = recommendMethod(
      makeIntake({
        category: 'career',
        question: '最近工作节奏怎么样',
        focusAreas: ['————', '跳槽时机'],
      }),
    )

    expect(withoutShells.method).toBe('liuyao')
    expect(withDecisionFocus.method).toBe('qimen')
  })
})
