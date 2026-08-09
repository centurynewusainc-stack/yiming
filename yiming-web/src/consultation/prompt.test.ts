import { describe, expect, it } from 'vitest'
import { buildConsultationReportPrompt } from './prompt'

describe('buildConsultationReportPrompt', () => {
  it('requires evidence-backed conclusions and plain-language translation', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '分开两周，偶尔联系。',
        focusAreas: ['行动建议'],
      },
      'liuyao',
      {
        originalHexagram: { name: '乾为天' },
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      },
    )

    expect(prompt).toContain('每一个关键结论都必须给出对应依据')
    expect(prompt).toContain('术语后必须追加白话解释')
    expect(prompt).toContain('行动建议必须是可执行动作')
    expect(prompt).toContain('不要只写“保持冷静”“顺其自然”')
    expect(prompt).toContain('表达风格：专业清晰')
    expect(prompt).toContain('阅读边界（六爻阅读边界）')
    expect(prompt).toContain('不是吉凶宣判')
  })

  it('injects gentle preferredStyle into the prompt', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '',
        focusAreas: [],
        preferredStyle: 'gentle',
      },
      'liuyao',
      {},
    )

    expect(prompt).toContain('表达风格：温和安抚')
  })

  it('injects deep preferredStyle into the prompt', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '这次跳槽怎么看更合适？',
        background: '',
        focusAreas: ['行动建议'],
        preferredStyle: 'deep',
      },
      'qimen',
      {},
    )

    expect(prompt).toContain('表达风格：深入分析')
  })

  it('requires explicit liuyao-specific fields when method is liuyao', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '分开两周，偶尔联系。',
        focusAreas: ['行动建议'],
      },
      'liuyao',
      {
        originalHexagram: { name: '乾为天' },
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      },
    )

    expect(prompt).toContain('本卦')
    expect(prompt).toContain('变卦')
    expect(prompt).toContain('动爻')
    expect(prompt).toContain('世应')
    expect(prompt).toContain('用神')
    expect(prompt).toContain('应期线索')
    expect(prompt).toContain('每条建议必须对应一条具体依据')
    expect(prompt).toContain('在现有 JSON 结构中表达这些六爻信息')
    expect(prompt).toContain('coreSignals')
    expect(prompt).toContain('explanation')
    expect(prompt).toContain('六神只作气氛辅助')
    expect(prompt).toContain('恐吓式断语')
    expect(prompt).toContain('点名对应爻位六亲')
    expect(prompt).toContain('世应地支六冲/六合/六害/相刑')
    expect(prompt).toContain('不得臆造六冲/六合/六害/相刑')
    expect(prompt).toContain('日旬空亡')
    expect(prompt).toContain('不得臆造空亡')
    expect(prompt).toContain('月破')
    expect(prompt).toContain('不得臆造月破')
    expect(prompt).toContain('日破')
    expect(prompt).toContain('不得臆造日破')
    expect(prompt).toContain('化进')
    expect(prompt).toContain('不得臆造化进/化退')
    expect(prompt).toContain('日害')
    expect(prompt).toContain('不得臆造日害')
    expect(prompt).toContain('月害')
    expect(prompt).toContain('不得臆造月害')
    expect(prompt).toContain('日刑')
    expect(prompt).toContain('不得臆造日刑')
    expect(prompt).toContain('月刑')
    expect(prompt).toContain('不得臆造月刑')
    expect(prompt).toContain('日半合')
    expect(prompt).toContain('不得臆造日半合')
    expect(prompt).toContain('月半合')
    expect(prompt).toContain('不得臆造月半合')
    expect(prompt).toContain('三合')
    expect(prompt).toContain('不得臆造三合')
    expect(prompt).toContain('家庭→父母')
    expect(prompt).toContain('财运/感情→妻财')
    expect(prompt).toContain('同六亲消歧')
    expect(prompt).toContain('议题类别：感情关系')
    expect(prompt).toContain('用神消歧提示：妻财')
    expect(prompt).toContain('感情互动与关系边界')
    expect(prompt).toContain('行动建议对齐议题「感情关系」')
    expect(prompt).toContain('隐性因素提示')
    expect(prompt).toContain('议题行动对齐')
  })

  it('does not add liuyao-only constraints for qimen prompts', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '现在适合换工作吗？',
        background: '最近在看新机会，但还没投简历。',
        focusAreas: ['行动建议'],
      },
      'qimen',
      { escapeType: 'yang', bureauNumber: 3 },
    )

    expect(prompt).not.toContain('本卦')
    expect(prompt).not.toContain('变卦')
    expect(prompt).not.toContain('动爻')
    expect(prompt).not.toContain('世应')
    expect(prompt).not.toContain('应期线索')
    expect(prompt).not.toContain('每条建议必须对应一条具体依据')
    expect(prompt).toContain('奇门知识依据')
  })

  it('requires liuyao prompts to explain why use-god and timing are emphasized', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '分开两周，偶尔联系。',
        focusAreas: ['行动建议'],
      },
      'liuyao',
      {
        originalHexagram: { name: '乾为天' },
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      },
    )

    expect(prompt).toContain('为什么重点看这个信号')
    expect(prompt).toContain('为什么先看这个时间窗口')
  })

  it('requires bazi prompts to explain the current命理 focus, why those signals matter, and translate terms', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '未来一年适合主动扩大事业投入吗？',
        background: '目前工作稳定，但想评估是否该把更多精力投到长期发展上。',
        focusAreas: ['长期方向', '节奏判断'],
      },
      'bazi',
      {
        fourPillars: {
          year: '甲子',
          month: '乙卯',
          day: '丙午',
          hour: '丁酉',
        },
      },
    )

    expect(prompt).toContain('说明当前命理重心')
    expect(prompt).toContain('为什么重点看这些命理信号')
    expect(prompt).toContain('把命理术语翻成普通用户能读懂的语言')
    expect(prompt).toContain('不得改算四柱、十神、十二长生、藏干或纳音')
    expect(prompt).toContain('heuristic-v1')
    expect(prompt).toContain('日主：甲（偏弱）')
    expect(prompt).toContain('十神：月劫财')
    expect(prompt).toContain('事业→官杀与食伤输出')
    expect(prompt).toContain('同十神消歧')
    expect(prompt).toContain('日支与月支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造日月六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('日支与时支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造日时六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('日支与年支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造年日六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('月支与时支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造月时六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('年支与月支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造年月六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('年支与时支六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('不得臆造年时六冲/六合/六害/相刑/半合')
    expect(prompt).toContain('日旬空亡')
    expect(prompt).toContain('不得臆造空亡')
    expect(prompt).toContain('议题类别：事业发展')
    expect(prompt).toContain('十神消歧提示')
    expect(prompt).toContain('事业岗位与规则压力')
    expect(prompt).toContain('八字知识依据')
    expect(prompt).toContain('bazi.day-master-strength')
    expect(prompt).toContain('bazi.five-elements-balance')
    expect(prompt).toContain('知识依据：<中文主题名>')
    expect(prompt).toContain('日主强弱判断')
  })

  it('only injects the bazi knowledge context into bazi reports', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      {
        originalHexagram: { name: '乾为天' },
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      },
    )

    expect(prompt).not.toContain('八字知识依据')
    expect(prompt).not.toContain('bazi.day-master-strength')
  })

  it('requires qimen prompts to explain the current situation focus, why those signals matter, and translate terms', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '现在适合推进新合作吗？',
        background: '已经有初步接触，但还在观察对方的稳定性和资源兑现能力。',
        focusAreas: ['行动建议', '节奏判断'],
      },
      'qimen',
      { escapeType: 'yang', bureauNumber: 3 },
    )

    expect(prompt).toContain('说明当前局势重心')
    expect(prompt).toContain('解释为什么重点看这些门象、星象或落宫信号')
    expect(prompt).toContain('把术数术语翻成用户能读懂的策略语言')
    expect(prompt).toContain('天地盘干相同')
    expect(prompt).toContain('伏吟象')
    expect(prompt).toContain('反吟象')
    expect(prompt).toContain('不得臆造反吟')
    expect(prompt).toContain('门迫')
    expect(prompt).toContain('不得臆造门迫')
    expect(prompt).toContain('星迫')
    expect(prompt).toContain('不得臆造星迫')
    expect(prompt).toContain('空亡')
    expect(prompt).toContain('不得臆造空亡')
    expect(prompt).toContain('击刑')
    expect(prompt).toContain('不得臆造击刑')
    expect(prompt).toContain('入墓')
    expect(prompt).toContain('不得臆造入墓')
    expect(prompt).toContain('事业/综合→开门')
    expect(prompt).toContain('财运→生门')
    expect(prompt).toContain('家庭/感情→休门')
    expect(prompt).toContain('同门象消歧')
    expect(prompt).toContain('议题类别：事业发展')
    expect(prompt).toContain('门象消歧提示')
    expect(prompt).toContain('事业推进入口')
  })

  it('keeps method-specific instructions isolated by method after refactor', () => {
    const liuyaoPrompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我该主动联系吗？',
        background: '分开两周，偶尔联系。',
        focusAreas: ['行动建议'],
      },
      'liuyao',
      {
        originalHexagram: { name: '乾为天' },
        useGod: { relation: '妻财', yaoPositions: [4] },
        worldYao: 3,
        responseYao: 6,
      },
    )

    const baziPrompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '未来几年适合继续深耕当前方向吗？',
        background: '想判断长期发展。',
        focusAreas: ['长期发展'],
      },
      'bazi',
      {
        fourPillars: {
          year: '甲子',
          month: '乙卯',
          day: '丙午',
          hour: '丁酉',
        },
      },
    )

    const qimenPrompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '现在适合推进这个合作吗？',
        background: '我想判断时机和策略。',
        focusAreas: ['行动建议'],
      },
      'qimen',
      { escapeType: 'yang', bureauNumber: 3 },
    )

    expect(liuyaoPrompt).toContain('本卦')
    expect(liuyaoPrompt).not.toContain('说明当前命理重心')
    expect(baziPrompt).toContain('说明当前命理重心')
    expect(baziPrompt).not.toContain('说明当前局势重心')
    expect(qimenPrompt).toContain('说明当前局势重心')
    expect(qimenPrompt).not.toContain('说明当前命理重心')
  })

  it('requires zhougong prompts to identify dream imagery, explain traditional focus, translate plainly, and give practical reminders', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '我梦见自己一直追着一个熟人跑，这代表什么？',
        background: '最近反复想到之前没处理完的一段关系。',
        focusAreas: ['梦境含义', '现实提醒'],
      },
      'zhougong',
      {
        dreamDescription: '我梦见自己一直追着一个熟人跑，却怎么也追不上。',
        keywords: ['追逐', '熟人'],
      },
    )

    expect(prompt).toContain('明确指出核心梦境意象')
    expect(prompt).toContain('给出传统解释重心')
    expect(prompt).toContain('翻译成现代白话')
    expect(prompt).toContain('醒后情绪底色')
    expect(prompt).toContain('恐吓式断语')
    expect(prompt).toContain('感情→关系边界/互动试探')
    expect(prompt).toContain('同议题消歧')
    expect(prompt).toContain('议题类别：感情关系')
    expect(prompt).toContain('解梦消歧提示')
    expect(prompt).toContain('感情互动边界与沟通节奏')
    expect(prompt).toContain('给出现实提醒')
  })

  it('requires palmistry prompts to identify core palm features, explain why they matter, translate plainly, and give practical reminders', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '最近总觉得节奏乱，手相里能看出现在该怎么调整吗？',
        background: '工作和生活的安排都比较满，想知道当前更该先稳住什么。',
        focusAreas: ['现实提醒', '节奏判断'],
      },
      'palmistry',
      {
        lineSummary: '三大主线整体可辨，但中段有一些干扰纹。',
        lifeLine: '生命线较长但中段略乱',
        headLine: '智慧线较直但有杂纹',
        heartLine: '感情线起伏明显',
      },
    )

    expect(prompt).toContain('明确指出核心掌纹特征')
    expect(prompt).toContain('解释这些特征为什么重要')
    expect(prompt).toContain('翻译成普通用户能读懂的语言')
    expect(prompt).toContain('不是图像识别或医疗诊断')
    expect(prompt).toContain('事业→智慧线与分心项')
    expect(prompt).toContain('同议题消歧')
    expect(prompt).toContain('议题类别：事业发展')
    expect(prompt).toContain('手相消歧提示')
    expect(prompt).toContain('智慧线专注')
    expect(prompt).toContain('给出现实提醒')
  })

  it('does not inject zhougong knowledge for blank dream shells', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'dream',
        question: '反复梦见空白场景代表什么？',
        background: '',
        focusAreas: [],
      },
      'zhougong',
      {
        keywords: ['', '   '],
        categories: [{ name: '   ' }],
        fortune: 'invalid',
      },
    )

    expect(prompt).not.toContain('解梦知识依据')
    expect(prompt).not.toContain('zhougong.dream-core-signals')
    expect(prompt).toContain('禁止编造核心意象')
    expect(prompt).toContain('梦象信号尚不充分')
    expect(prompt).not.toContain('必须明确指出核心梦境意象')
    expect(prompt).not.toContain('解梦消歧提示')
  })

  it('does not inject palmistry knowledge for blank line shells', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'fortune',
        question: '手相能看出当前节奏吗？',
        background: '',
        focusAreas: [],
      },
      'palmistry',
      {
        lineSummary: '   ',
        lifeLine: '',
        headLine: '   ',
        heartLine: '',
      },
    )

    expect(prompt).not.toContain('手相知识依据')
    expect(prompt).not.toContain('palmistry.main-lines-pressure')
    expect(prompt).toContain('禁止编造掌纹识别结果')
    expect(prompt).toContain('主线信号尚不充分')
    expect(prompt).not.toContain('明确指出核心掌纹特征')
    expect(prompt).not.toContain('手相消歧提示')
  })

  it('does not inject liuyao knowledge for blank chart shells', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '最近工作节奏很乱，六爻能看出什么？',
        background: '',
        focusAreas: [],
      },
      'liuyao',
      { question: '最近工作节奏很乱，六爻能看出什么？' },
    )

    expect(prompt).not.toContain('六爻知识依据')
    expect(prompt).not.toContain('liuyao.world-response-use-god')
    expect(prompt).toContain('勿编造用神消歧')
    expect(prompt).not.toContain('用神消歧提示')
    expect(prompt).toContain('禁止编造本卦、变卦、动爻、世应、用神或应期')
    expect(prompt).not.toContain('必须明确输出：本卦、变卦、动爻、世应、用神、应期线索')
  })

  it('does not inject qimen knowledge for blank chart shells', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'fortune',
        question: '当前局势该怎么看？',
        background: '',
        focusAreas: [],
      },
      'qimen',
      { question: '当前局势该怎么看？' },
    )

    expect(prompt).not.toContain('奇门知识依据')
    expect(prompt).not.toContain('qimen.duty-and-useful-palace')
    expect(prompt).toContain('勿编造门象消歧')
    expect(prompt).not.toContain('门象消歧提示')
    expect(prompt).toContain('禁止编造局数、九宫、值符值使、用神宫或门星断语')
    expect(prompt).not.toContain('必须说明当前局势重心')
  })

  it('does not invent bazi ten-god focus hints when chart is skipped', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '今年事业节奏怎么看？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      { skippedReason: '出生信息不完整或格式无效，暂不生成八字盘' },
    )

    expect(prompt).toContain('八字盘尚未生成时，勿编造十神消歧')
    expect(prompt).not.toContain('十神消歧提示')
    expect(prompt).toContain('禁止编造四柱、十神、强弱或用神方向')
    expect(prompt).not.toContain('必须说明当前命理重心')
  })

  it('omits blank guardianBuddha from bazi prompt payload and forbids inventing it', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'career',
        question: '今年事业节奏怎么看？',
        background: '',
        focusAreas: [],
      },
      'bazi',
      {
        dayMaster: '甲',
        fourPillars: {
          year: { stem: '甲', branch: '子' },
          month: { stem: '丙', branch: '寅' },
          day: { stem: '戊', branch: '午' },
          hour: { stem: '庚', branch: '申' },
        },
        guardianBuddha: '',
        personalityTraits: [],
        chartData: {
          guardianBuddha: '—',
          personalityTraits: ['···'],
          dayMaster: '甲',
        },
      },
    )

    expect(prompt).toContain('禁止编造本命佛')
    expect(prompt).toContain('guardianBuddha 缺失')
    expect(prompt).not.toMatch(/"guardianBuddha"\s*:/)
    expect(prompt).not.toMatch(/"personalityTraits"\s*:/)
  })

  it('omits punctuation-only question, background, and focus areas from the prompt', () => {
    const prompt = buildConsultationReportPrompt(
      {
        category: 'relationship',
        question: '对方最近态度变化，还要不要继续联系？',
        background: '————',
        focusAreas: ['····', '行动建议', '———'],
      },
      'liuyao',
      { originalHexagram: '水雷屯' },
    )

    expect(prompt).toContain('用户问题：对方最近态度变化，还要不要继续联系？')
    expect(prompt).toContain('用户背景：未提供')
    expect(prompt).toContain('关注重点：行动建议')
    expect(prompt).not.toContain('————')
    expect(prompt).not.toContain('····')
  })
})
