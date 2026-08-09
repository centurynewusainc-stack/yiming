/**
 * 「长河 · 拾级」设计 tokens 单一来源
 * 设计文档：docs/superpowers/specs/2026-07-23-frontend-redesign-river-steps-v1-design.md
 *
 * 同源约束（designTokens.test.ts 断言）：
 * - tailwind.config.cjs 的扩展须包含同名色值与 fontFamily.serif
 * - src/index.css 的 :root 须声明同名 CSS 变量（--lan-500 等）
 * - 后端 buildShareShell 换肤时（P4）从这里取色
 */

/** 玄基：页面/卡片基底，偏蓝的夜 */
export const voidColors = {
  950: '#050507',
  900: '#0A0A0E',
  850: '#101018',
  800: '#16161F',
  750: '#1E1E2A',
} as const

/** 夜澜：命与依据——盘面、程序信号、知识依据、ambient 氛围 */
export const lanColors = {
  900: '#141B33',
  700: '#22305C',
  500: '#3D55A0',
  300: '#7C8FD4',
  100: '#C7D0F2',
} as const

/** 曦金：行动——CTA、行动建议、时间窗、点亮态（保留品牌橙） */
export const xiColors = {
  700: '#B36A00',
  600: '#FF7A00',
  500: '#FF9900',
  400: '#FFAD33',
  100: '#FFE9C7',
} as const

/** 语义色 */
export const semanticColors = {
  success: '#4CAF7D',
  warning: '#FFB020',
  danger: '#E5484D',
} as const

/** 庄重标题字族：宋体只用于「需要被相信」的位置 */
export const serifFontFamily = '"Noto Serif SC","Songti SC","STSong",serif'

/** 签名渐变「夜航」：页面大背景 */
export const nightVoyageGradient =
  'radial-gradient(1200px 600px at 70% -10%, #141B33 0%, #050507 60%)'

/** 签名渐变「破晓」：主 CTA */
export const dawnGradient = 'linear-gradient(135deg, #FF9900, #FF7A00)'

/** 使用纪律（设计文档 §3.1 写死）：曦金只给行动，夜澜只给命与依据 */
export const TOKEN_DISCIPLINE = {
  xiForActionOnly: true,
  lanForChartAndBasisOnly: true,
  maxXiAccentsPerViewport: 3,
} as const

/** Hallmark 命理案头系统：新视觉优先使用这些语义 token。 */
export const hallmarkTokens = {
  paper: '#F6F3EC',
  paperDeep: '#E9E3D6',
  paperLight: '#FFFDF8',
  ink: '#17171B',
  inkSoft: '#5B5960',
  vermilion: '#A84B2A',
  jade: '#387C6C',
  line: 'rgba(23, 23, 27, 0.14)',
  display: serifFontFamily,
  body: '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif',
} as const
