import { resolveCloudOwnerId } from '../core/account'
import { saveAnonymousBirthProfile } from '../core/anonymousProfile'
import { buildDestinyReading } from '../core/destinyReading'
import {
  EINSTEIN_CASE_ID as CASE_ID,
  EINSTEIN_CASE_THREAD_IDS,
  EINSTEIN_PUBLIC_OWNER_ID,
} from '../core/historicalCase'
import { addRecord, findRecordById } from '../core/history'
import { useAppStore } from '../core/store'
import { createConsultationThread } from '../consultation/service'
import {
  DESTINY_PROFILE_PROMPT_VERSION,
  generateDestinyProfileReport,
  type DestinyProfileReport,
} from '../consultation/destinyProfileReport'
import { syncCreatedConsultationRecord } from '../consultation/reportSyncHelpers'
import { ensureAnonymousShareOwnerId } from '../consultation/shareApi'
import { getConsultationThreads } from '../consultation/storage'
import type { ConsultationCategory, ConsultationIntake, ConsultationThread } from '../consultation/types'
import { buildKlineFromBaziTimeCycles, type KlineData } from '../games/lifekline/logic'
import { calculateBaziTimeCycles } from '../games/bazi/time'
import { getAIAnalysis } from '../masters/service'
import { getConsultationRecords } from '../records/recordApi'
import { syncConsultationRecord } from '../records/recordApi'
import { buildConsultationSyncPayload } from '../consultation/recordSync'
import { resolvePreciseBirthMoment } from '../time/preciseBirthMoment'
import type { DivinationRecord } from '../types'

const BIRTH_DATE = '1879-03-14'
const BIRTH_TIME = '11:30'

const questions: Array<{
  key: Exclude<keyof typeof EINSTEIN_CASE_THREAD_IDS, 'lifekline'>
  category: Exclude<ConsultationCategory, 'dream'>
  question: string
  focusAreas: string[]
}> = [
  {
    key: 'natal',
    category: 'fortune',
    question: '从阿尔伯特·爱因斯坦的出生八字看，他的本命格局、日主强弱、十神结构与核心性格倾向如何？',
    focusAreas: ['本命格局', '日主强弱', '十神结构'],
  },
  {
    key: 'career',
    category: 'career',
    question: '从阿尔伯特·爱因斯坦的本命八字看，他长期事业天赋、学术创造方式与职业节奏呈现什么结构？',
    focusAreas: ['事业天赋', '创造表达', '长期职业节奏'],
  },
  {
    key: 'wealth',
    category: 'wealth',
    question: '从阿尔伯特·爱因斯坦的本命八字看，他人生长期财富结构、资源观念与现实回报模式如何？',
    focusAreas: ['财富结构', '资源配置', '现实回报'],
  },
  {
    key: 'relationship',
    category: 'relationship',
    question: '从阿尔伯特·爱因斯坦的本命八字看，他长期亲密关系模式、情感需求与相处课题如何？',
    focusAreas: ['亲密关系', '情感需求', '长期相处模式'],
  },
  {
    key: 'family',
    category: 'family',
    question: '从阿尔伯特·爱因斯坦的本命八字看，他长期家庭角色、责任边界与亲缘互动模式如何？',
    focusAreas: ['家庭角色', '责任边界', '亲缘互动'],
  },
  {
    key: 'fortune',
    category: 'fortune',
    question: '按阿尔伯特·爱因斯坦的本命八字推演，当前 2026 丙午流年与其长期大运结构形成什么命理关系？',
    focusAreas: ['当前流年', '大运关系', '阶段节奏'],
  },
]

const historicalBackground = [
  `历史案例标识：${CASE_ID}`,
  '出生资料：1879 年 3 月 14 日 11:30，德意志帝国符腾堡王国乌尔姆。',
  '时间来源采用出生记录所载乌尔姆当地平太阳时（LMT）；程序排盘保留 11:30 的出生地民用钟面分量，并同时保存 IANA 历史时区与经纬度换算轨迹。',
  '这是历史命盘复盘与规则验证，只能以确定性盘面为依据；已知人物成就不能反向冒充命理证据。',
].join('\n')

const profile = (() => {
  const preciseBirth = resolvePreciseBirthMoment({
    localDate: BIRTH_DATE,
    localTime: BIRTH_TIME,
    timezoneId: 'Europe/Berlin',
    timePrecision: 'exact',
    location: {
      name: '乌尔姆，德国',
      latitude: 48.4011,
      longitude: 9.9876,
      source: 'imported',
      precision: 'city',
    },
    clockPolicy: 'civil',
    tzdbVersion: 'runtime-icu',
  })

  return {
    gender: 'male' as const,
    birthDate: BIRTH_DATE,
    birthTime: BIRTH_TIME,
    birthPlace: '德意志帝国符腾堡王国乌尔姆（出生记录时间：当地平太阳时 LMT）',
    preciseBirth,
  }
})()

const getOrCreateConsultation = async (
  intake: ConsultationIntake,
  onProgress: (message: string) => void,
): Promise<ConsultationThread> => {
  const existing = getConsultationThreads().find(
    (thread) =>
      thread.intake.question === intake.question &&
      thread.intake.birthInfo?.birthDate === BIRTH_DATE &&
      thread.recommendation.method === 'bazi',
  )

  if (existing) {
    onProgress(`复用已存在的${existing.intake.category}八字记录，并重新核验云端同步。`)
    await syncCreatedConsultationRecord(existing)
    return existing
  }

  const thread = await createConsultationThread(intake)
  if (thread.recommendation.method !== 'bazi') {
    throw new Error(`${intake.category}未按长期出生盘问题进入八字引擎，而是进入 ${thread.recommendation.method}`)
  }
  await syncCreatedConsultationRecord(thread)
  return thread
}

const syncPublicConsultation = async (
  key: Exclude<keyof typeof EINSTEIN_CASE_THREAD_IDS, 'lifekline'>,
  thread: ConsultationThread,
  profileReport: DestinyProfileReport,
) => {
  const publicThread: ConsultationThread = {
    ...thread,
    id: EINSTEIN_CASE_THREAD_IDS[key],
    isUnlocked: true,
    updatedAt: Date.now(),
  }
  const basePayload = buildConsultationSyncPayload(EINSTEIN_PUBLIC_OWNER_ID, publicThread)
  const evidenceSignals = Array.from(new Set([
    ...publicThread.fullReport.divinationBasis.coreSignals,
    ...profileReport.sections.flatMap((section) => section.evidence.map((item) => item.signal)),
  ])).slice(0, 12)
  await syncConsultationRecord({
    ...basePayload,
    thread: {
      ...basePayload.thread,
      title: profileReport.title,
      summary: profileReport.executiveSummary,
      detail: {
        ...basePayload.thread.detail,
        verdict: {
          title: profileReport.title,
          conclusion: profileReport.executiveSummary,
          confidence: profileReport.confidence.level,
          confidenceReason: profileReport.confidence.reason,
        },
        whyThisMatters: {
          title: '命局主轴',
          text: [
            profileReport.chartThesis.pattern,
            profileReport.chartThesis.dayMaster,
            profileReport.chartThesis.keyMechanism,
          ].join(' '),
        },
        evidence: {
          title: '确定性盘面与 DeepSeek 解读依据',
          items: evidenceSignals,
          explanation: profileReport.sections
            .map((section) => `${section.title}：${section.finding}`)
            .join('\n'),
        },
        translation: {
          title: '面向用户的命理解读',
          strengths: profileReport.strengths,
          challenges: profileReport.challenges,
          practicalGuidance: profileReport.practicalGuidance,
        },
        timing: {
          title: profileReport.timing.scope,
          summary: [
            ...profileReport.timing.opportunities,
            ...profileReport.timing.pressures,
          ].join('；'),
          windows: profileReport.timing.windows.map((text, index) => ({
            label: `窗口 ${index + 1}`,
            text,
          })),
        },
        warnings: [profileReport.boundary],
        historicalCase: {
          caseId: CASE_ID,
          kind: key,
          subject: '阿尔伯特·爱因斯坦',
          question: thread.intake.question,
          deterministicBasis: evidenceSignals,
          profileReport,
          generation: {
            provider: 'deepseek',
            promptVersion: DESTINY_PROFILE_PROMPT_VERSION,
            status: 'generated_and_validated',
            generatedAt: Date.now(),
          },
        },
      },
    },
  })
  return publicThread.id
}

const extractSparseKline = (text: string): Partial<KlineData>[] => {
  try {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/)
    if (!match) return []
    const parsed = JSON.parse(match[1] || match[0]) as { years?: Array<Partial<KlineData>> }
    return Array.isArray(parsed.years) ? parsed.years : []
  } catch {
    return []
  }
}

const syncPublicLifeKline = async (record: DivinationRecord) => {
  const data = record.data as {
    kline?: KlineData[]
    timePolicy?: { version?: string }
  }
  const kline = Array.isArray(data.kline) ? data.kline : []
  const first = kline[0]
  const last = kline.at(-1)
  const deepseekSamples = extractSparseKline(record.analysis || '')
  const sampleSummary = deepseekSamples.slice(0, 4).map((item) =>
    `${item.year || '—'}年 ${item.score ?? '—'}分${item.summary ? `（${item.summary}）` : ''}`,
  ).join('、')
  await syncConsultationRecord({
    ownerId: EINSTEIN_PUBLIC_OWNER_ID,
    thread: {
      threadId: EINSTEIN_CASE_THREAD_IDS.lifekline,
      method: 'bazi',
      category: 'fortune',
      preferredStyle: 'deep',
      title: '爱因斯坦百年大运与流年年谱',
      summary: `${kline.length} 年确定性年谱已保存；${first?.year || 1879} 至 ${last?.year || 1978} 年的大运与流年干支由程序计算，DeepSeek 只补充解释与评分。`,
      isUnlocked: true,
      updatedAt: record.timestamp,
      detail: {
        verdict: {
          title: '百年岁运实算',
          conclusion: deepseekSamples.length
            ? `DeepSeek 已为 ${deepseekSamples.length} 个代表年份补充结构化评分与简述：${sampleSummary}。完整百年干支仍以程序年谱为准。`
            : '确定性百年年谱已生成；DeepSeek 原始解释已随案例档案保存。',
        },
        resultCard: null,
        whyThisMatters: {
          title: '如何理解这条曲线',
          text: '先看大运与流年的确定性干支，再把 AI 评分当作解释性观察，而不是历史事实。',
        },
        evidence: {
          title: '计算依据',
          items: ['己卯年 · 丁卯月 · 丙申日 · 甲午时', `${kline.length} 年流年干支`, `时间政策 ${data.timePolicy?.version || 'bazi-time-v1'}`],
          explanation: '出生资料进入八字大运引擎，年龄、年份、流年干支和大运均由程序生成。',
        },
        translation: {
          title: '白话读法',
          text: '曲线用于浏览人生阶段节奏；分数不是历史成就评价。',
        },
        actionLinks: [],
        timing: {
          title: '年谱范围',
          summary: `${first?.year || 1879}—${last?.year || 1978}，共 ${kline.length} 个年度节点。`,
          windows: [],
        },
        warnings: ['这是历史命盘的规则复盘，不以人物已知成就反推命理结论。'],
        historicalCase: {
          caseId: CASE_ID,
          kind: 'lifekline',
          subject: '阿尔伯特·爱因斯坦',
          kline,
          analysis: record.analysis || '',
        },
      },
    },
  })
}

const createLifeKlineRecord = async (onProgress: (message: string) => void) => {
  const recordId = `${CASE_ID}-lifekline-v1`
  const existing = await findRecordById(recordId)
  if (existing?.analysis) {
    onProgress('复用已存在的人生 K 线 DeepSeek 记录。')
    await syncPublicLifeKline(existing)
    return { recordId, years: Array.isArray((existing.data as { kline?: unknown[] }).kline) ? (existing.data as { kline: unknown[] }).kline.length : 0, analysisChars: existing.analysis.length, reused: true }
  }

  const cycles = calculateBaziTimeCycles(
    { year: 1879, month: 3, day: 14, hour: 11, minute: 30 },
    '男',
    20,
    true,
  )
  const deterministicYears = [...(cycles.childLimit ? [cycles.childLimit] : []), ...cycles.daYun]
    .flatMap((period) => period.years.map((year) => ({
      age: year.nominalAge,
      year: year.year,
      yearGanZhi: year.ganZhi,
      daYun: period.ganZhi,
    })))

  const master = useAppStore.getState().selectedMaster
  if (!master) throw new Error('本机没有可用的 AI 大师配置')

  const analysisData = {
    type: 'lifekline',
    caseId: CASE_ID,
    name: '阿尔伯特·爱因斯坦',
    gender: '男',
    birthDate: BIRTH_DATE,
    birthTime: BIRTH_TIME,
    birthPlace: profile.birthPlace,
    timePolicy: cycles.policy,
    deterministicYears,
    generatedAt: Date.now(),
  }
  const analysis = await getAIAnalysis(analysisData, master, 'lifekline', undefined)
  const kline = buildKlineFromBaziTimeCycles(cycles, extractSparseKline(analysis))
  const recordData = { ...analysisData, cycles, kline }
  const record: DivinationRecord = {
    id: recordId,
    type: 'lifekline',
    timestamp: Date.now(),
    data: recordData,
    master: { id: master.id, name: master.name, description: master.description },
    analysis,
  }
  await addRecord(record)
  await syncPublicLifeKline(record)
  return { recordId, years: kline.length, analysisChars: analysis.length, reused: false }
}

export const runEinsteinCaseSeed = async (onProgress: (message: string) => void = () => undefined) => {
  saveAnonymousBirthProfile(profile)
  const ownerId = resolveCloudOwnerId() ?? await ensureAnonymousShareOwnerId()
  const destinyReading = buildDestinyReading(profile, new Date())
  const threads: ConsultationThread[] = []

  for (const [index, item] of questions.entries()) {
    onProgress(`正在计算并生成 DeepSeek 解读：${index + 1}/${questions.length} · ${item.category}`)
    const thread = await getOrCreateConsultation({
      category: item.category,
      question: item.question,
      background: historicalBackground,
      focusAreas: item.focusAreas,
      urgency: 'low',
      birthInfo: profile,
      preferredStyle: 'deep',
    }, onProgress)
    onProgress(`正在使用 ${DESTINY_PROFILE_PROMPT_VERSION} 生成${item.focusAreas[0]}专用档案。`)
    const profileReport = await generateDestinyProfileReport({
      topic: item.key,
      subjectName: '阿尔伯特·爱因斯坦',
      question: item.question,
      birthFacts: [
        '1879-03-14',
        '11:30 LMT',
        '乌尔姆，德国',
        '男',
      ],
      divinationData: thread.divinationData,
      programSignals: thread.fullReport.divinationBasis.coreSignals,
    })
    threads.push(thread)
    await syncPublicConsultation(item.key, thread, profileReport)
  }

  onProgress('正在计算并存储人生 K 线与百年大运流年。')
  const lifeKline = await createLifeKlineRecord(onProgress)
  const cloudRecords = await getConsultationRecords(EINSTEIN_PUBLIC_OWNER_ID)
  const storedThreadIds = new Set(cloudRecords.map((record) => record.threadId))

  return {
    caseId: CASE_ID,
      localOwnerId: ownerId,
      publicOwnerId: EINSTEIN_PUBLIC_OWNER_ID,
    subject: {
      name: '阿尔伯特·爱因斯坦',
      birthDate: BIRTH_DATE,
      birthTime: `${BIRTH_TIME} LMT`,
      birthPlace: '乌尔姆，德国',
      coordinates: [48.4011, 9.9876],
      timezoneId: profile.preciseBirth.timezoneId,
      resolvedUtc: profile.preciseBirth.resolvedUtc,
      utcOffsetMinutes: profile.preciseBirth.utcOffsetMinutes,
    },
    deterministic: {
      fourPillars: destinyReading.chart.pillars,
      dayMaster: destinyReading.chart.dayMaster,
      currentYear: destinyReading.current.year,
      currentDaYun: destinyReading.current.daYun.ganZhi,
      currentLiuNian: destinyReading.current.liuNian.ganZhi,
      annualWindow: destinyReading.annual.map(({ year, ganZhi, daYunGanZhi }) => ({ year, ganZhi, daYunGanZhi })),
    },
    consultations: threads.map((thread) => ({
      threadId: EINSTEIN_CASE_THREAD_IDS[questions.find((item) => item.question === thread.intake.question)?.key || 'natal'],
      category: thread.intake.category,
      method: thread.recommendation.method,
      title: thread.fullReport.summary.title,
      coreSignals: thread.fullReport.divinationBasis.coreSignals,
      deepseekStructuredReport: true,
      promptVersion: DESTINY_PROFILE_PROMPT_VERSION,
      postgresStored: storedThreadIds.has(EINSTEIN_CASE_THREAD_IDS[questions.find((item) => item.question === thread.intake.question)?.key || 'natal']),
    })),
    lifeKline,
    storedConsultationCount: Object.values(EINSTEIN_CASE_THREAD_IDS).filter((threadId) => storedThreadIds.has(threadId)).length,
  }
}

const button = document.querySelector<HTMLButtonElement>('#run')
const status = document.querySelector<HTMLElement>('#status')

if (button && status) {
  button.addEventListener('click', async () => {
    button.disabled = true
    const messages: string[] = []
    const onProgress = (message: string) => {
      messages.push(message)
      status.textContent = messages.join('\n')
    }
    try {
      const result = await runEinsteinCaseSeed(onProgress)
      status.textContent = `${messages.join('\n')}\n\n完成：\n${JSON.stringify(result, null, 2)}`
      document.documentElement.dataset.seedStatus = 'complete'
    } catch (error) {
      status.textContent = `${messages.join('\n')}\n\n失败：${error instanceof Error ? error.message : String(error)}`
      document.documentElement.dataset.seedStatus = 'failed'
    } finally {
      button.disabled = false
    }
  })
}
