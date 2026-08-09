import { usefulDoorGloss } from '../categoryGloss'
import {
  readQimenBureauLabel,
  readQimenBureauNumber,
  readQimenEscapeType,
} from '../../games/qimen/bureauAnchor'
import {
  readQimenDutyChief,
  readQimenDutyDoor,
  readQimenZhiFuPalace,
  readQimenZhiShiPalace,
} from '../../games/qimen/dutyAnchor'
import { readQimenUsefulGod } from '../../games/qimen/usefulGod'
import { findQimenDoorPressure, findQimenFanYinPalace, findQimenFuYinPalace, findQimenHourKongWang, findQimenJiXing, findQimenRuMu, findQimenStarPressure, formatQimenFanYinLabel, formatQimenPalaceLabel } from '../../games/qimen/yinYangPattern'
import type { ConsultationMethod, ConsultationReport, ConsultationThread } from '../types'
import {
  createActionLink,
  createResultCard,
  createTimingSection,
  createWhyThisMatters,
  getCategoryTimingReasons,
  getPrimaryAction,
  isNonEmptyString,
  isRecord,
} from './helpers'
import type { QimenSource, SpecializedReportModel } from './types'

const getQimenSource = (value: unknown): QimenSource | null => {
  if (!isRecord(value)) return null

  const { dutyChief, dutyDoor, palaces, keyPoints, xunShou, hour, zhiFuPalace, zhiShiPalace, bureauNumber, escapeType, usefulGod } =
    value

  const isPalace = (
    palace: unknown,
  ): palace is {
    position: number
    name: string
    direction: string
    earthStem: string
    heavenStem: string
    star: string
    door: string
    deity: string
    isCenter: boolean
  } =>
    isRecord(palace) &&
    typeof palace.position === 'number' &&
    isNonEmptyString(palace.name) &&
    isNonEmptyString(palace.direction) &&
    isNonEmptyString(palace.earthStem) &&
    isNonEmptyString(palace.heavenStem) &&
    isNonEmptyString(palace.star) &&
    isNonEmptyString(palace.door) &&
    typeof palace.deity === 'string' &&
    typeof palace.isCenter === 'boolean'

  const parsedDutyChief = readQimenDutyChief(dutyChief)
  const parsedDutyDoor = readQimenDutyDoor(dutyDoor)
  const parsedZhiFuPalace = readQimenZhiFuPalace(zhiFuPalace)
  const parsedZhiShiPalace = readQimenZhiShiPalace(zhiShiPalace)
  if (!parsedDutyChief || !parsedDutyDoor) return null
  if (!Array.isArray(palaces) || palaces.length === 0 || !palaces.every(isPalace)) return null
  if (!Array.isArray(keyPoints) || keyPoints.length === 0 || !keyPoints.every(isNonEmptyString)) return null

  const normalizedPalaces = palaces.map((palace) => ({
    position: palace.position,
    name: palace.name.trim(),
    direction: palace.direction.trim(),
    earthStem: palace.earthStem.trim(),
    heavenStem: palace.heavenStem.trim(),
    star: palace.star.trim(),
    door: palace.door.trim(),
    deity: palace.deity.trim(),
    isCenter: palace.isCenter,
  }))

  return {
    dutyChief: parsedDutyChief,
    dutyDoor: parsedDutyDoor,
    palaces: normalizedPalaces,
    keyPoints: keyPoints.map((item) => item.trim()),
    ...(isNonEmptyString(xunShou) ? { xunShou: xunShou.trim() } : {}),
    ...(isNonEmptyString(hour) ? { hour: hour.trim() } : {}),
    ...(parsedZhiFuPalace != null ? { zhiFuPalace: parsedZhiFuPalace } : {}),
    ...(parsedZhiShiPalace != null ? { zhiShiPalace: parsedZhiShiPalace } : {}),
    ...(readQimenBureauNumber(bureauNumber) != null
      ? { bureauNumber: readQimenBureauNumber(bureauNumber)! }
      : {}),
    ...(readQimenEscapeType(escapeType) != null ? { escapeType: readQimenEscapeType(escapeType)! } : {}),
    ...(isRecord(usefulGod) &&
    typeof usefulGod.method === 'string' &&
    isNonEmptyString(usefulGod.note)
      ? (() => {
          const parsed = readQimenUsefulGod(usefulGod)
          return parsed
            ? {
                usefulGod: {
                  method: usefulGod.method,
                  relationHint: parsed.relationHint,
                  palacePosition: parsed.palacePosition,
                  direction: parsed.direction,
                  note: usefulGod.note.trim(),
                },
              }
            : {}
        })()
      : {}),
  }
}

type BuildGenericModel = (method: ConsultationMethod, report: ConsultationReport) => SpecializedReportModel

export const buildQimenSpecializedReport = (
  thread: Pick<ConsultationThread, 'recommendation' | 'divinationData'> &
    Partial<Pick<ConsultationThread, 'intake'>>,
  report: ConsultationReport,
  buildGenericModel: BuildGenericModel,
): SpecializedReportModel => {
  const base = buildGenericModel('qimen', report)
  const source = getQimenSource(thread.divinationData)

  if (!source) return base

  const category = thread.intake?.category
  const keyPalace =
    source.palaces.find((palace) => palace.position === source.zhiFuPalace) ??
    source.palaces.find((palace) => palace.door === source.dutyDoor) ??
    source.palaces[0]
  const actionDirection = keyPalace ? `${keyPalace.name}${keyPalace.direction ? `这条线` : ''}` : '当前这条线'
  const qimenPriority = source.keyPoints[0]
  const bureauLabel = readQimenBureauLabel(source)
  const fuYin = findQimenFuYinPalace(source.palaces)
  const fuYinLabel = fuYin ? formatQimenPalaceLabel(fuYin) : null
  const fuYinHint = fuYinLabel ? `${fuYinLabel}天地盘同干（伏吟象）` : null
  const fanYin = findQimenFanYinPalace(source.palaces)
  const fanYinHint = (() => {
    if (!fanYin) return null
    const label = formatQimenFanYinLabel(fanYin)
    return label ? `${label}（反吟象）` : null
  })()
  const doorPressure = findQimenDoorPressure(source.palaces, {
    dutyDoor: source.dutyDoor,
    zhiShiPalace: source.zhiShiPalace,
  })
  const doorPressureHint = (() => {
    if (!doorPressure) return null
    const palaceName = formatQimenPalaceLabel(doorPressure.palace)
    if (!palaceName) return null
    return `${doorPressure.door}临${palaceName}（${doorPressure.doorElement}克${doorPressure.palaceElement}，门迫象）`
  })()
  const starPressure = findQimenStarPressure(source.palaces, {
    dutyChief: source.dutyChief,
    zhiFuPalace: source.zhiFuPalace,
  })
  const starPressureHint = (() => {
    if (!starPressure) return null
    const palaceName = formatQimenPalaceLabel(starPressure.palace)
    if (!palaceName) return null
    return `${starPressure.star}临${palaceName}（${starPressure.starElement}克${starPressure.palaceElement}，星迫象）`
  })()
  const kongWang = findQimenHourKongWang({
    xunShou: source.xunShou,
    hourGanZhi: source.hour,
  })
  const kongWangHint = kongWang
    ? `时支${kongWang.hourBranch}落${kongWang.xunShou}旬空（空亡象）`
    : null
  const jiXing = findQimenJiXing(source.palaces, {
    usefulGodPalace: source.usefulGod?.palacePosition,
    zhiShiPalace: source.zhiShiPalace,
    zhiFuPalace: source.zhiFuPalace,
  })
  const jiXingHint = (() => {
    if (!jiXing) return null
    const palaceName = formatQimenPalaceLabel(jiXing.palace)
    if (!palaceName) return null
    return `天盘${jiXing.stem}临${palaceName}（击刑象）`
  })()
  const ruMu = findQimenRuMu(source.palaces, {
    usefulGodPalace: source.usefulGod?.palacePosition,
    zhiShiPalace: source.zhiShiPalace,
    zhiFuPalace: source.zhiFuPalace,
  })
  const ruMuHint = (() => {
    if (!ruMu) return null
    const palaceName = formatQimenPalaceLabel(ruMu.palace)
    if (!palaceName) return null
    return `天盘${ruMu.stem}临${palaceName}（入墓象）`
  })()

  const doorGloss = usefulDoorGloss(source.usefulGod?.relationHint, category)

  return {
    ...base,
    translation: {
      title: '白话解释',
      text: [
        source.usefulGod
          ? `程序用神宫看${source.usefulGod.relationHint}在${source.usefulGod.palacePosition}宫（${source.usefulGod.direction}；${doorGloss}），白话是：先顺着这条入口小范围试探，再决定是否加码。`
          : `${source.dutyDoor}与${source.dutyChief}提示先找对行动入口与节奏，再推进。`,
        fuYinHint
          ? `${fuYinHint}，白话是：节奏容易原地打转，先换入口再加压。`
          : '',
        fanYinHint
          ? `${fanYinHint}，白话是：节奏易对冲拉扯，先降压换入口再试探。`
          : '',
        doorPressureHint
          ? `${doorPressureHint}，白话是：入口受阻感偏强，先放缓加压、换更顺的试探口。`
          : '',
        starPressureHint
          ? `${starPressureHint}，白话是：策略锚点受阻感偏强，先降压换策略口再小范围试探。`
          : '',
        kongWangHint
          ? `${kongWangHint}，白话是：试探力偏虚，先验证再加压。`
          : '',
        jiXingHint
          ? `${jiXingHint}，白话是：节奏易卡顿受制，先降压换入口再小范围试探。`
          : '',
        ruMuHint
          ? `${ruMuHint}，白话是：力量易被收束，先稳住再小范围试探。`
          : '',
        source.keyPoints[0] ?? '',
      ]
        .filter(Boolean)
        .join(''),
    },
    resultCard: createResultCard('奇门局势重点', [
      { label: '局势重心', value: report.divinationBasis.coreSignals[2] ?? report.situation.currentState },
      ...(bureauLabel ? [{ label: '局数', value: bureauLabel }] : []),
      {
        label: '值使门',
        value:
          source.zhiShiPalace != null
            ? `${source.dutyDoor}（${source.zhiShiPalace}宫）`
            : source.dutyDoor,
      },
      {
        label: '值符星',
        value:
          source.zhiFuPalace != null
            ? `${source.dutyChief}（${source.zhiFuPalace}宫）`
            : source.dutyChief,
      },
      ...(source.usefulGod
        ? [
            {
              label: '用神宫',
              value: `${source.usefulGod.relationHint}·${source.usefulGod.palacePosition}宫·${source.usefulGod.direction}`,
            },
          ]
        : []),
      ...(fuYinHint ? [{ label: '伏吟提示', value: fuYinHint }] : []),
      ...(fanYinHint ? [{ label: '反吟提示', value: fanYinHint }] : []),
      ...(doorPressureHint ? [{ label: '门迫提示', value: doorPressureHint }] : []),
      ...(starPressureHint ? [{ label: '星迫提示', value: starPressureHint }] : []),
      ...(kongWangHint ? [{ label: '空亡提示', value: kongWangHint }] : []),
      ...(jiXingHint ? [{ label: '击刑提示', value: jiXingHint }] : []),
      ...(ruMuHint ? [{ label: '入墓提示', value: ruMuHint }] : []),
      { label: '关键落宫', value: keyPalace ? `${keyPalace.name} · ${keyPalace.direction}` : '局位待观察' },
      { label: '行动方向', value: source.keyPoints[0] ?? '先试探，再推进' },
    ]),
    whyThisMatters: createWhyThisMatters('为什么这样看', '奇门更强调局势、时机和行动顺序，而不是只看单一结果。', [
      source.zhiShiPalace != null
        ? `值使门${source.dutyDoor}落在${source.zhiShiPalace}宫，提示当前最适合优先观察的外部机会窗口。`
        : `${source.dutyDoor}提示当前最适合优先观察的外部机会窗口。`,
      source.zhiFuPalace != null
        ? `值符星${source.dutyChief}落在${source.zhiFuPalace}宫，代表当前盘面中最值得优先参考的策略信号。`
        : `${source.dutyChief}代表当前盘面中最值得优先参考的策略信号。`,
      keyPalace
        ? `${keyPalace.name}落在${keyPalace.direction}，说明这轮判断更适合先顺着当前局势找入口。`
        : '当前局势仍要先找对入口，再决定是否扩大动作。',
      ...(source.usefulGod
        ? [
            `程序用神宫启发式：${source.usefulGod.relationHint}在${source.usefulGod.palacePosition}宫（${source.usefulGod.direction}）。${source.usefulGod.note}`,
          ]
        : []),
      ...(fuYinHint
        ? [`程序伏吟：${fuYinHint}，白话边界是先换入口再加压，不得写成必然失败。`]
        : []),
      ...(fanYinHint
        ? [`程序反吟：${fanYinHint}，白话边界是先降压换入口再试探，不得写成必然失败。`]
        : []),
      ...(doorPressureHint
        ? [`程序门迫：${doorPressureHint}，白话边界是先放缓加压再换入口，不得写成必然失败。`]
        : []),
      ...(starPressureHint
        ? [`程序星迫：${starPressureHint}，白话边界是先降压换策略口再试探，不得写成必然失败。`]
        : []),
      ...(kongWangHint
        ? [`程序空亡：${kongWangHint}，白话边界是先验证再加压，不得写成必然无效或必然失败。`]
        : []),
      ...(jiXingHint
        ? [`程序击刑：${jiXingHint}，白话边界是先降压换入口再试探，不得写成必然失败或绝对凶。`]
        : []),
      ...(ruMuHint
        ? [`程序入墓：${ruMuHint}，白话边界是先稳住再小范围试探，不得写成必然困死或绝对凶。`]
        : []),
    ]),
    actionLinks: [
      createActionLink(
        report.divinationBasis.coreSignals[0] ?? (source.usefulGod ? `用神宫：${source.usefulGod.palacePosition}宫` : '门象信号一'),
        source.usefulGod
          ? `程序用神宫取${source.usefulGod.relationHint}（${source.usefulGod.palacePosition}宫·${source.usefulGod.direction}），白话是：先沿这条入口小试，不要立刻压重。`
          : `${source.dutyDoor}说明机会窗口已经打开，但更适合先小范围试探，而不是立刻压重。`,
        `${qimenPriority}，${getPrimaryAction(report, 0, category)}`,
      ),
      createActionLink(
        report.divinationBasis.coreSignals[1] ?? '门象信号二',
        `${source.dutyChief}更像是在提醒你先把判断和节奏理顺，再决定要不要继续加码。`,
        getPrimaryAction(report, 1, category),
      ),
      createActionLink(
        report.divinationBasis.coreSignals[2] ?? '局势信号三',
        report.situation.obstacle
          ? `${keyPalace ? `${keyPalace.name} / ${keyPalace.direction}` : actionDirection}提示当前最重要的是先稳住动作边界，避免${report.situation.obstacle}带来的额外消耗。`
          : `${keyPalace ? `${keyPalace.name} / ${keyPalace.direction}` : actionDirection}提示当前更适合先守住节奏，再看是否需要继续推进。`,
        getPrimaryAction(report, 2, category),
      ),
    ],
    timing: createTimingSection(
      '为什么先看这个时间窗口',
      '奇门更适合看局势变化和动作时机，所以时间窗口重点在“什么时候动更顺”。',
      getCategoryTimingReasons(category) ?? [
        `${source.dutyDoor}对应的是这轮局势里最值得优先观察的行动入口。`,
        keyPalace
          ? `${keyPalace.name}所在方位提示当前更适合顺势推进，不适合逆势硬冲。`
          : '先确认入口和节奏，再决定是否扩大动作范围。',
        '7 / 30 / 90 天更适合当成观察局势是否顺势展开的三个复盘节点。',
      ],
      [
        { label: '7天', text: report.timeline.sevenDays },
        { label: '30天', text: report.timeline.thirtyDays },
        { label: '90天', text: report.timeline.ninetyDays },
      ],
    ),
  }
}
