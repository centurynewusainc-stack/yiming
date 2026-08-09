import type { PreferredStyle } from './types'

export const asPreferredStyle = (value: unknown): PreferredStyle | null =>
  value === 'professional' || value === 'gentle' || value === 'deep' ? value : null

export const preferredStyleLabel = (style: PreferredStyle | undefined): string => {
  if (style === 'gentle') return '温和安抚'
  if (style === 'deep') return '深入分析'
  return '专业清晰'
}

/** 咨询报告 / 游戏解盘 prompt 同源表达风格约束 */
export const preferredStylePromptHint = (style: PreferredStyle | undefined): string => {
  if (style === 'gentle') {
    return '表达风格：温和安抚，先稳住情绪再给动作，避免生硬指令。'
  }
  if (style === 'deep') {
    return '表达风格：深入分析，允许更完整的术数推演与边界说明，但仍需落到可执行动作。'
  }
  return '表达风格：专业清晰，结论与依据并重，动作建议具体可执行。'
}
