import type { ConsultationMethod } from './types'

/** 与公开分享壳（backend/modules/shareSnapshots.js）同源，改文案时两边一起改 */
export const ZHOUGONG_READING_BOUNDARY_BODY =
  '程序梦象是象征提醒与情绪底色，不是预言；解读避免恐吓式断语，落到可执行的现实动作。'
export const PALMISTRY_READING_BOUNDARY_BODY =
  '用于节奏与边界提醒，不是医疗诊断，也不是寿命或疾病断言；咨询主线字段为启发式（非图像识别定论），请优先落到可执行的减负与边界动作。'
export const LIUYAO_READING_BOUNDARY_BODY =
  '程序卦象与应期是节奏线索，不是吉凶宣判；世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合与日/月半合仅以程序检出为准，解读避免恐吓式断语，落到可观察、可撤回的小动作。'
export const QIMEN_READING_BOUNDARY_BODY =
  '局数、值使值符与用神宫是时空入口线索，不是定局预言；伏吟/反吟/门迫/星迫/空亡、击刑与入墓仅以程序检出为准，先用低风险试探，再决定是否加压。'
export const BAZI_READING_BOUNDARY_BODY =
  '日主强弱与十神结构是阶段节奏线索，不是命运宣判；日月/日时/年日/月时/年月/年时六冲/六合/六害/相刑/半合与空亡仅以程序检出为准，解读避免恐吓式断语，落到可观察、可执行的小调整。'

export const readingBoundaryByMethod: Partial<Record<ConsultationMethod, { title: string; body: string }>> = {
  zhougong: { title: '解梦阅读边界', body: ZHOUGONG_READING_BOUNDARY_BODY },
  palmistry: { title: '手相阅读边界', body: PALMISTRY_READING_BOUNDARY_BODY },
  liuyao: { title: '六爻阅读边界', body: LIUYAO_READING_BOUNDARY_BODY },
  qimen: { title: '奇门阅读边界', body: QIMEN_READING_BOUNDARY_BODY },
  bazi: { title: '八字阅读边界', body: BAZI_READING_BOUNDARY_BODY },
}

/** 咨询报告 / 游戏解盘 prompt 同源阅读边界约束 */
export const readingBoundaryPromptHint = (method: ConsultationMethod): string => {
  const boundary = readingBoundaryByMethod[method]
  if (!boundary) return ''
  return `阅读边界（${boundary.title}）：${boundary.body}`
}
