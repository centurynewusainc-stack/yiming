import type { BaziCurrentTimeContext } from '../games/bazi/time'
import type { LifeObject } from '../memory/lifeModel'
import type { DestinyTimeEvidence, DestinyTimeSignal, DestinyTimeWindow } from '../types/destinyTime'

const DAY = 24 * 60 * 60 * 1000
const WINDOW_DAYS: Record<Exclude<DestinyTimeWindow, 'year'>, number> = { today: 1, '7d': 7, '30d': 30, '90d': 90 }
const CONFLICT_RELATIONS = new Set(['六冲', '六害', '相刑'])
const SUPPORT_RELATIONS = new Set(['六合', '半合'])
const PILLAR_LABEL = { year: '年', month: '月', day: '日', hour: '时' } as const

const stableHash = (value: string): string => {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

const makeSignal = (input: {
  window: Exclude<DestinyTimeWindow, 'year'>
  signalType: DestinyTimeSignal['signalType']
  title: string
  summary: string
  evidence: DestinyTimeEvidence[]
  policyVersion: string
  sourceKey: string
  now: number
}): DestinyTimeSignal => {
  const sourceHash = `${input.policyVersion}:${stableHash(input.sourceKey)}`
  return {
    id: `local_time_${stableHash(sourceHash)}`,
    window: input.window,
    signalType: input.signalType,
    title: input.title,
    summary: input.summary,
    startsAt: input.now,
    endsAt: input.now + WINDOW_DAYS[input.window] * DAY,
    evidence: input.evidence,
    generatedAt: input.now,
    policyVersion: input.policyVersion,
    sourceHash,
    status: 'active',
    updatedAt: input.now,
  }
}

const chartEvidence = (current: BaziCurrentTimeContext): DestinyTimeEvidence[] => [
  {
    kind: 'chart',
    ref: `bazi-current-${current.year}`,
    version: current.policyVersion,
    label: `${current.daYun.ganZhi}大运、${current.liuNian.ganZhi}流年`,
  },
  {
    kind: 'knowledge',
    ref: 'bazi.timing-phase-judgment',
    version: '2026-08-05',
    label: '阶段与时机判断',
  },
]

export const buildTimeSignals = (
  current: BaziCurrentTimeContext,
  lifeObjects: LifeObject[],
  now = Date.now(),
): DestinyTimeSignal[] => {
  const evidence = chartEvidence(current)
  const result: DestinyTimeSignal[] = [makeSignal({
    window: '90d',
    signalType: 'observation',
    title: `当前阶段：${current.daYun.ganZhi}大运 · ${current.liuNian.ganZhi}流年`,
    summary: '这是程序计算的阶段坐标，不代表必然吉凶。未来九十天先用现实反馈验证资源、关系与行动节奏，再决定是否加码。',
    evidence,
    policyVersion: current.policyVersion,
    sourceKey: `stage:${current.year}:${current.daYun.ganZhi}:${current.liuNian.ganZhi}`,
    now,
  })]

  const relations = [
    ...(current.daYunFacts?.relations ?? []).map((item) => ({ ...item, source: '大运' })),
    ...current.liuNianFacts.relations.map((item) => ({ ...item, source: '流年' })),
  ]
  const conflict = relations.find((item) => CONFLICT_RELATIONS.has(item.kind))
  const support = relations.find((item) => SUPPORT_RELATIONS.has(item.kind))
  if (conflict) {
    result.push(makeSignal({
      window: '30d',
      signalType: 'risk',
      title: `观察${conflict.source}与${PILLAR_LABEL[conflict.natalPillar]}柱${conflict.kind}的拉扯`,
      summary: '这类关系只表示结构张力，不等于失败。先降低一次性投入，设置一个可撤回的小步骤，再根据真实反馈调整。',
      evidence,
      policyVersion: current.policyVersion,
      sourceKey: `relation:${current.year}:${conflict.source}:${conflict.natalPillar}:${conflict.kind}`,
      now,
    }))
  } else if (support) {
    result.push(makeSignal({
      window: '30d',
      signalType: 'opportunity',
      title: `验证${support.source}与${PILLAR_LABEL[support.natalPillar]}柱${support.kind}的呼应`,
      summary: '呼应不等于必然顺利。选择一个成本可控的机会窗口，小范围确认条件兑现后再加码。',
      evidence,
      policyVersion: current.policyVersion,
      sourceKey: `relation:${current.year}:${support.source}:${support.natalPillar}:${support.kind}`,
      now,
    }))
  }

  result.push(makeSignal({
    window: '7d',
    signalType: 'action',
    title: '把阶段判断落到一个可验证动作',
    summary: '未来七天只选择一项可完成、可观察、可撤回的行动，并记录结果；命理结构不能替代现实证据。',
    evidence,
    policyVersion: current.policyVersion,
    sourceKey: `action:${current.year}:${current.daYun.ganZhi}:${current.liuNian.ganZhi}`,
    now,
  }))

  const authorized = lifeObjects
    .filter((item) => item.userConfirmed && item.allowContext && item.status !== 'archived')
    .filter((item) => !item.validFrom || item.validFrom <= now)
    .filter((item) => !item.validUntil || item.validUntil >= now)
    .sort((left, right) => (right.occurredAt ?? right.updatedAt) - (left.occurredAt ?? left.updatedAt))
    .slice(0, 2)
  for (const item of authorized) {
    const lifeEvidence: DestinyTimeEvidence[] = [
      { kind: 'life_object', ref: item.id, label: item.title },
      ...evidence.slice(0, 1),
    ]
    result.push(makeSignal({
      window: item.kind === 'goal' || item.kind === 'decision' ? '30d' : '90d',
      signalType: item.kind === 'goal' || item.kind === 'decision' ? 'action' : 'observation',
      title: item.kind === 'goal' ? `推进已授权目标：${item.title}` : `回看已授权背景：${item.title}`,
      summary: item.kind === 'goal' || item.kind === 'decision'
        ? '把它拆成一个三十天内可核验的下一步；阶段信号只帮助安排节奏，不替你作决定。'
        : '将这条真实经历作为阶段背景，观察它是否仍影响当前选择；不一致时以你的最新确认和现实反馈为准。',
      evidence: lifeEvidence,
      policyVersion: current.policyVersion,
      sourceKey: `life:${item.id}:${item.updatedAt}:${current.year}`,
      now,
    }))
  }

  return result.slice(0, 8)
}
