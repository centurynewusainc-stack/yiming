export const BASE_PROMPTS = {
  CORE_CONSTRAINTS: '生成一张512×512头像插画。保持原人物的性别表达、脸型、五官关系、发型与主体构图；画面不得出现文字、水印或拼图。',
  QUALITY_CHECK: '交付前检查：单张正方形图像、人物身份特征可辨、性别表达一致、发型与构图稳定、无文字水印。',
} as const

export const RENDER_STYLE_PROMPTS = {
  chibi: {
    template: '将人物转化为精致的Q版古风角色：约二头身比例，线条圆润，表情自然；用克制的汉服纹样、发饰与暖色环境光营造轻盈的东方幻想氛围。不要过度放大眼睛，不要改变年龄与身份特征。',
    quality: '角色辨识度高，造型完整，轮廓清楚，材质细腻。',
  },
  shuimo: {
    template: '以现代水墨人物画呈现：墨色有干湿浓淡，轮廓用线流畅，局部淡彩，背景保留呼吸感。服饰与环境可融入山水意象，但人物五官关系和原构图保持稳定。',
    quality: '墨色层次清楚，留白自然，人物神态可辨，无脏灰糊化。',
  },
  cyberpunk: {
    template: '构建高级赛博古风头像：将传统服装剪裁、金属纹样与低饱和蓝紫光效结合，少量香槟金作为焦点。科技装饰服务于人物，不遮挡面部，不改变身份特征。',
    quality: '光影层次清晰，古典与未来元素平衡，面部不受霓虹污染。',
  },
} as const

export const AVAILABLE_RENDER_STYLES = ['chibi', 'shuimo', 'cyberpunk'] as const
export type RenderStyleId = (typeof AVAILABLE_RENDER_STYLES)[number]

export function buildCompletePrompt(renderStyleId: string, additionalContext?: string): string {
  if (!AVAILABLE_RENDER_STYLES.includes(renderStyleId as RenderStyleId)) {
    throw new Error(`未找到指定的渲染风格配置: ${renderStyleId}`)
  }
  const style = RENDER_STYLE_PROMPTS[renderStyleId as RenderStyleId]
  return [
    BASE_PROMPTS.CORE_CONSTRAINTS,
    style.template,
    `质量要求：${style.quality}`,
    additionalContext?.trim() ? `用户补充要求：${additionalContext.trim()}` : '',
    BASE_PROMPTS.QUALITY_CHECK,
  ].filter(Boolean).join('\n\n')
}
