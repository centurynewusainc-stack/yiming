import type { CSSProperties } from 'react'

export type MethodGlyphMethod = 'liuyao' | 'qimen' | 'bazi' | 'zhougong' | 'palmistry' | 'lifekline'

interface MethodGlyphProps {
  method: MethodGlyphMethod
  size?: number
  className?: string
  style?: CSSProperties
}

/**
 * 术法符号（几何化，线宽 1.5）：六爻=六爻线、奇门=九宫格、八字=四柱、
 * 解梦=月相、手相=掌线弧、人生K线=趋势线。
 * 用 currentColor 描边，父级控制颜色（纪律：默认夜澜 lan-300）。
 */
const MethodGlyph = ({ method, size = 28, className, style }: MethodGlyphProps) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className,
    style,
  }

  if (method === 'liuyao') {
    // 六爻：自下而上六爻线，二、五为断爻
    const yaos = [18, 15, 12, 9, 6, 3]
    return (
      <svg {...common}>
        {yaos.map((y, index) =>
          index === 1 || index === 4 ? (
            <g key={y}>
              <line x1="4" y1={y + 1.5} x2="10" y2={y + 1.5} />
              <line x1="14" y1={y + 1.5} x2="20" y2={y + 1.5} />
            </g>
          ) : (
            <line key={y} x1="4" y1={y + 1.5} x2="20" y2={y + 1.5} />
          ),
        )}
      </svg>
    )
  }

  if (method === 'qimen') {
    // 奇门：九宫格
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="1" />
        <line x1="9.17" y1="3.5" x2="9.17" y2="20.5" />
        <line x1="14.83" y1="3.5" x2="14.83" y2="20.5" />
        <line x1="3.5" y1="9.17" x2="20.5" y2="9.17" />
        <line x1="3.5" y1="14.83" x2="20.5" y2="14.83" />
      </svg>
    )
  }

  if (method === 'bazi') {
    // 八字：四柱竖条
    return (
      <svg {...common}>
        {[4.5, 9.5, 14.5, 19.5].map((x) => (
          <g key={x}>
            <line x1={x} y1="4" x2={x} y2="10" />
            <line x1={x} y1="14" x2={x} y2="20" />
          </g>
        ))}
      </svg>
    )
  }

  if (method === 'zhougong') {
    // 解梦：月相
    return (
      <svg {...common}>
        <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />
        <path d="M17 4l.6 1.7L19.3 6l-1.7.6L17 8.3l-.6-1.7L14.7 6l1.7-.3L17 4Z" />
      </svg>
    )
  }

  if (method === 'palmistry') {
    // 手相：三条掌线弧
    return (
      <svg {...common}>
        <path d="M4 9c3-2.5 6.5-3.5 10-2.5 2.3.7 4.3 2 6 4" />
        <path d="M4 13.5c3.5-1.8 7-1.8 10.5 0 2 .9 3.8 2.2 5.5 3.8" />
        <path d="M5 18c3-1.2 6-1 8.5.8" />
      </svg>
    )
  }

  // lifekline：趋势线
  return (
    <svg {...common}>
      <polyline points="4,17 9,12 13,14 20,6" />
      <circle cx="20" cy="6" r="1.4" fill="currentColor" stroke="none" />
      <line x1="4" y1="20.5" x2="20" y2="20.5" opacity="0.5" />
    </svg>
  )
}

export default MethodGlyph
