/** 程序盘面信号关键词（与 frontend programSignals.PROGRAM_SIGNAL_MARKERS 同源） */
const PROGRAM_SIGNAL_MARKERS = [
  '用神',
  '应期',
  '日主',
  '当前大运',
  '当前流年',
  '知识依据',
  '核心意象',
  '梦境主题',
  '情绪底色',
  '掌纹整体',
  '生命线',
  '智慧线',
  '感情线',
  '通根',
  '十神',
  '月令长生',
  '日柱纳音',
  '局数',
  '变爻',
  '动爻日辰',
  '六亲',
  '六神',
  '值使门',
  '值符星',
  '值符落宫',
  '值使落宫',
  '伏吟',
  '反吟',
  '门迫',
  '星迫',
  '空亡',
  '击刑',
  '入墓',
  '世应六冲',
  '世应六合',
  '世应六害',
  '世应相刑',
  '日月六冲',
  '日月六合',
  '日月六害',
  '日月相刑',
  '日月半合',
  '日时六冲',
  '日时六合',
  '日时六害',
  '日时相刑',
  '日时半合',
  '年日六冲',
  '年日六合',
  '年日六害',
  '年日相刑',
  '年日半合',
  '月时六冲',
  '月时六合',
  '月时六害',
  '月时相刑',
  '月时半合',
  '年月六冲',
  '年月六合',
  '年月六害',
  '年月相刑',
  '年月半合',
  '年时六冲',
  '年时六合',
  '年时六害',
  '年时相刑',
  '年时半合',
  '月破',
  '日破',
  '化进',
  '化退',
  '日害',
  '月害',
  '日刑',
  '月刑',
  '日半合',
  '月半合',
  '三合',
  '出生信息',
]

const isProgramSignal = (signal) => PROGRAM_SIGNAL_MARKERS.some((marker) => signal.includes(marker))

/** 实质盘面文本：排除空白与仅标点/间隔符（与前端 chartString 同源） */
const hasSubstantialChartText = (value) => /[^\s·・\-—–（）()【】\[\]「」""'']/u.test(value)

/** 程序标签后无有效取值（如「伏吟：」「核心意象：   」「用神：（）」）不算有效盘面信号 */
const isBlankProgramSignalShell = (signal) => {
  const trimmed = signal.trim()
  if (!trimmed) return true
  if (!isProgramSignal(trimmed)) return false
  const colonIndex = trimmed.search(/[：:]/)
  if (colonIndex < 0) return false
  const value = trimmed.slice(colonIndex + 1).trim()
  if (!value) return true
  // 仅剩标点/间隔符，无实质取值（与前端 programSignals 同源）
  return !hasSubstantialChartText(value)
}

/** 知识主题 ID → 中文标题（与 knowledge 各法 themes 的 frontmatter 同源，供列表/分享改写） */
const KNOWLEDGE_TOPIC_TITLES = {
  'bazi.day-master-strength': '日主强弱判断',
  'bazi.five-elements-balance': '五行旺衰与平衡',
  'bazi.hidden-stems-roots': '藏干与通根',
  'bazi.ten-gods-basics': '十神基础角色',
  'bazi.timing-phase-judgment': '阶段与时机判断',
  'bazi.useful-god-direction': '用神与喜忌方向',
  'liuyao.moving-day-relations': '动变与日月生克',
  'liuyao.six-relations-spirits': '六亲六神读法',
  'liuyao.world-response-use-god': '世应与用神',
  'liuyao.yingqi-window': '应期观察窗口',
  'palmistry.main-lines-pressure': '主线与压力纹',
  'qimen.action-window': '奇门行动窗口',
  'qimen.duty-and-useful-palace': '值符值使与用神宫',
  'qimen.escape-bureau': '阴阳遁与局数',
  'qimen.palace-fly-reading': '飞宫盘面读法',
  'zhougong.dream-core-signals': '梦象核心读法',
}

/**
 * 用户可见盘面：知识依据/旧 sync 知识框架改写为中文标题；未知 slug 丢弃。
 * 冒号后 payload 须实质文本，拒「知识框架：—」「知识依据：···」类空壳。
 */
const sanitizeKnowledgeFrameworkLabel = (text) => {
  if (text.includes('知识依据')) {
    const raw = text.replace(/^.*?知识依据：\s*/u, '').trim()
    if (!raw || !hasSubstantialChartText(raw)) return null
    if (raw.includes('.')) {
      const title = KNOWLEDGE_TOPIC_TITLES[raw]
      return title && hasSubstantialChartText(title) ? `知识框架：${title}` : null
    }
    return `知识框架：${raw}`
  }
  if (text.startsWith('知识框架：')) {
    const raw = text.slice('知识框架：'.length).trim()
    if (!raw || !hasSubstantialChartText(raw)) return null
    if (raw.includes('.')) {
      const title = KNOWLEDGE_TOPIC_TITLES[raw]
      return title && hasSubstantialChartText(title) ? `知识框架：${title}` : null
    }
    return `知识框架：${raw}`
  }
  return null
}

const sanitizeBasisSignal = (item) => {
  if (typeof item !== 'string' || !item.trim()) return null
  const text = item.trim()
  if (!hasSubstantialChartText(text) || isBlankProgramSignalShell(text)) return null
  if (text.includes('知识依据') || text.startsWith('知识框架：')) {
    return sanitizeKnowledgeFrameworkLabel(text)
  }
  return text
}

/** 改写后去重，避免 slug 与中文标题映射成同一框架标签重复占位 */
const sanitizeBasisSignals = (items, limit = 5) => {
  if (!Array.isArray(items)) return []
  const seen = new Set()
  const result = []
  for (const item of items) {
    const sanitized = sanitizeBasisSignal(item)
    if (!sanitized || seen.has(sanitized)) continue
    seen.add(sanitized)
    result.push(sanitized)
    if (result.length >= limit) break
  }
  return result
}

/** 正文清洗：去掉「知识依据：…」片段，避免 API/分享泄漏 slug */
const stripKnowledgeBasisText = (text) => {
  if (typeof text !== 'string' || !text.trim()) return text
  return text
    .replace(/知识依据：\s*[^\s，。；;、]+/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([，。；;])/gu, '$1')
    .replace(/([，。；;])\s+/gu, '$1')
    .trim()
}

/** 展示正文：去知识依据后仍须实质文本，拒仅标点壳（与前端 sanitizeDisplayProse 同源） */
const sanitizeDisplayProse = (value) => {
  if (typeof value !== 'string') return ''
  const text = stripKnowledgeBasisText(value)
  return hasSubstantialChartText(text) ? text : ''
}

const PROGRAM_HINT_LABEL = '程序线索：'
const FRAMEWORK_HINT_LABEL = '知识框架：'
const ACTION_HINT_LABEL = '议题行动：'
const SUMMARY_SENTENCE_END = /[。．！？\n]/u

const nextSummarySegmentIndex = (text, fromIndex) => {
  const markers = [ACTION_HINT_LABEL, FRAMEWORK_HINT_LABEL, PROGRAM_HINT_LABEL]
  let end = text.length
  for (const marker of markers) {
    const idx = text.indexOf(` ${marker}`, fromIndex)
    if (idx >= 0) end = Math.min(end, idx)
  }
  const rel = text.slice(fromIndex).search(SUMMARY_SENTENCE_END)
  if (rel >= 0) end = Math.min(end, fromIndex + rel)
  return end
}

/** 嵌入段空壳判定：首 token（去尾句读），避免「— 建议…」把后续正文算进 payload */
const embeddedHintShellToken = (payload) => {
  const token = payload.trim().split(/\s+/u)[0] ?? ''
  return token.replace(/[。．！？；;]+$/u, '')
}

const readEmbeddedHint = (text, label) => {
  const idx = text.indexOf(label)
  if (idx < 0) return { present: false, payload: '', shellToken: '', idx: -1, stripEnd: -1 }
  const payloadStart = idx + label.length
  const segmentEnd = nextSummarySegmentIndex(text, payloadStart)
  const rawSlice = text.slice(payloadStart, segmentEnd)
  const payload = rawSlice.trim()
  const shellToken = embeddedHintShellToken(payload)
  const leadingWs = rawSlice.match(/^\s*/u)?.[0].length ?? 0
  let stripEnd = payloadStart + leadingWs + shellToken.length
  if (SUMMARY_SENTENCE_END.test(text[stripEnd] ?? '')) stripEnd += 1
  if (text[stripEnd] === ' ') stripEnd += 1
  return { present: true, payload, shellToken, idx, stripEnd }
}

const stripEmbeddedHint = (text, label) => {
  const hint = readEmbeddedHint(text, label)
  if (!hint.present || hint.idx < 0) return text
  return `${text.slice(0, hint.idx)}${text.slice(hint.stripEnd)}`.replace(/\s{2,}/g, ' ').trim()
}

/** 云端摘要入口：剥离仅标点/空壳程序线索与 stale 知识框架段（与前端 ensureSummaryProgramHint 剥离同源） */
const sanitizeConsultationSummary = (value) => {
  let text = sanitizeDisplayProse(value)
  if (!text) return ''

  const program = readEmbeddedHint(text, PROGRAM_HINT_LABEL)
  if (
    program.present &&
    !(hasSubstantialChartText(program.shellToken) && !isBlankProgramSignalShell(program.shellToken))
  ) {
    text = stripEmbeddedHint(text, PROGRAM_HINT_LABEL)
  }

  const framework = readEmbeddedHint(text, FRAMEWORK_HINT_LABEL)
  if (
    framework.present &&
    !(hasSubstantialChartText(framework.shellToken) && !framework.shellToken.includes('.'))
  ) {
    text = stripEmbeddedHint(text, FRAMEWORK_HINT_LABEL)
  }

  const action = readEmbeddedHint(text, ACTION_HINT_LABEL)
  if (action.present && !hasSubstantialChartText(action.shellToken)) {
    text = stripEmbeddedHint(text, ACTION_HINT_LABEL)
  }

  return text
}

module.exports = {
  KNOWLEDGE_TOPIC_TITLES,
  PROGRAM_SIGNAL_MARKERS,
  hasSubstantialChartText,
  isBlankProgramSignalShell,
  sanitizeBasisSignal,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
  sanitizeConsultationSummary,
  stripKnowledgeBasisText,
}
