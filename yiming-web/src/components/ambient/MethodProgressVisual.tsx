import './methodProgressVisual.css'

export type ProgressMethod = 'bazi' | 'liuyao' | 'qimen' | 'palmistry' | 'zhougong'

interface MethodProgressVisualProps {
  method: ProgressMethod
  label?: string
}

const METHOD_LABELS: Record<ProgressMethod, string> = {
  bazi: '正在校准四柱',
  liuyao: '正在演算六爻',
  qimen: '正在排布九宫',
  palmistry: '正在辨识掌纹',
  zhougong: '正在梳理梦象',
}

const GLYPH_PATHS: Record<ProgressMethod, string[]> = {
  bazi: ['M32 18v28', 'M18 32h28', 'M22 22l20 20', 'M42 22L22 42'],
  liuyao: ['M19 22h26', 'M19 28h10m6 0h10', 'M19 35h10m6 0h10', 'M19 42h26'],
  qimen: ['M20 20h24v24H20z', 'M20 28h24M20 36h24', 'M28 20v24M36 20v24'],
  palmistry: ['M25 44c-8-9-6-23 1-25 3-1 4 3 5 8 0-10 5-12 8-7 2-8 7-7 8 1 5-5 9 3 7 10 0 12-5 20-13 23z'],
  zhougong: ['M39 18c-10 2-16 12-12 21 3 7 11 10 19 7-11 1-19-10-15-20 2-4 5-7 8-8z'],
}

export function MethodProgressVisual({ method, label = METHOD_LABELS[method] }: MethodProgressVisualProps) {
  return (
    <div
      className="method-progress"
      data-method={method}
      role="status"
      aria-label={label}
    >
      <svg aria-hidden="true" className="method-progress__instrument" viewBox="0 0 64 64">
        <defs>
          <radialGradient id={`progress-core-${method}`}>
            <stop offset="0" stopColor="#fff8d7" />
            <stop offset="0.34" stopColor="#efc16d" />
            <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle className="method-progress__halo" cx="32" cy="32" r="29" />
        <circle className="method-progress__orbit method-progress__orbit--outer" cx="32" cy="32" r="25" />
        <circle className="method-progress__orbit method-progress__orbit--inner" cx="32" cy="32" r="18" />
        <path className="method-progress__axis" d="M32 4v8M32 52v8M4 32h8M52 32h8" />
        {GLYPH_PATHS[method].map((pathData) => (
          <path className="method-progress__glyph" d={pathData} key={pathData} />
        ))}
        <circle className="method-progress__core" cx="32" cy="32" r="7" fill={`url(#progress-core-${method})`} />
        <circle className="method-progress__spark method-progress__spark--one" cx="12" cy="23" r="1.2" />
        <circle className="method-progress__spark method-progress__spark--two" cx="50" cy="16" r="0.9" />
        <circle className="method-progress__spark method-progress__spark--three" cx="48" cy="49" r="1.1" />
      </svg>
      <span className="method-progress__label">{label}</span>
    </div>
  )
}
