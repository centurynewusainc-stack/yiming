import { hasBaziSkippedReason } from '../games/bazi/chartAnchor'
import {
  dreamCategoryGloss,
  palmistryCategoryGloss,
  tenGodRoleGloss,
  getUseGodRelationGloss,
  usefulDoorGloss,
} from './categoryGloss'
import { buildCategoryFollowUpActionHint } from './categoryActionPlan'
import { hasValidConsultationChartSignal } from './chartSignalGate'
import { categoryLabel } from './reportTemplate'
import { buildBaziFollowUpKnowledgeHint } from '../knowledge/baziPromptContext'
import { buildLiuyaoFollowUpKnowledgeHint } from '../knowledge/liuyaoPromptContext'
import { buildPalmistryFollowUpKnowledgeHint } from '../knowledge/palmistryPromptContext'
import { buildQimenFollowUpKnowledgeHint } from '../knowledge/qimenPromptContext'
import { buildZhougongFollowUpKnowledgeHint } from '../knowledge/zhougongPromptContext'
import type { ConsultationCategory, ConsultationMethod } from './types'

const buildCategoryRecapHint = (
  method: ConsultationMethod,
  category: ConsultationCategory,
): string => {
  const topic = categoryLabel(category)
  if (method === 'liuyao') {
    const relation =
      category === 'family' || category === 'dream'
        ? '父母'
        : category === 'wealth' || category === 'relationship'
          ? '妻财'
          : category === 'career' || category === 'fortune'
            ? '官鬼'
            : null
    const gloss = relation ? getUseGodRelationGloss(relation, category) : '对应当前问题最相关的一处力量'
    return `议题回扣（${topic}）：${relation ? `${relation}（${gloss}）` : gloss}`
  }
  if (method === 'qimen') {
    const door =
      category === 'wealth'
        ? '生门'
        : category === 'family' || category === 'relationship'
          ? '休门'
          : category === 'career' || category === 'fortune'
            ? '开门'
            : undefined
    return `议题回扣（${topic}）：${usefulDoorGloss(door, category)}`
  }
  if (method === 'bazi') {
    const sample =
      category === 'wealth' || category === 'relationship'
        ? '正财'
        : category === 'family'
          ? '正印'
          : category === 'career' || category === 'fortune'
            ? '正官'
            : '比肩'
    return `议题回扣（${topic}）：${tenGodRoleGloss(sample, category)}`
  }
  if (method === 'zhougong') {
    return `议题回扣（${topic}）：${dreamCategoryGloss(category)}`
  }
  if (method === 'palmistry') {
    return `议题回扣（${topic}）：${palmistryCategoryGloss(category)}`
  }
  return `议题回扣（${topic}）`
}

/** 追问回复用的方法知识短提示（项目内主题，非 RAG） */
export const buildFollowUpKnowledgeHint = (
  method: ConsultationMethod,
  divinationData: unknown,
  category?: ConsultationCategory,
): string => {
  const isSkippedDivination = hasBaziSkippedReason(divinationData)

  const base =
    method === 'liuyao'
      ? buildLiuyaoFollowUpKnowledgeHint(divinationData)
      : method === 'qimen'
        ? buildQimenFollowUpKnowledgeHint(divinationData)
        : method === 'bazi'
          ? buildBaziFollowUpKnowledgeHint(divinationData)
          : method === 'zhougong'
            ? buildZhougongFollowUpKnowledgeHint(divinationData)
            : method === 'palmistry'
              ? buildPalmistryFollowUpKnowledgeHint(divinationData)
              : ''

  // 跳过排盘或空壳盘不注入方法议题回扣，避免无盘面时冒充用神/门象/梦象主线解读；议题行动仍可保留
  const recap =
    category &&
    !isSkippedDivination &&
    hasValidConsultationChartSignal(method, divinationData)
      ? buildCategoryRecapHint(method, category)
      : ''
  const action = category ? buildCategoryFollowUpActionHint(category) : ''
  const extras = [recap, action].filter(Boolean).join(' ')
  if (base && extras) return `${base} ${extras}`
  return base || (extras ? `${extras}。` : '')
}
