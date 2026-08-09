import { useEffect, useRef, useState } from 'react'
import { lanColors } from '../../styles/designTokens'

interface RiverCanvasProps {
  className?: string
  /** 流线数量（默认 5） */
  lines?: number
  /** 星点数量（默认 42） */
  particles?: number
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const MOBILE_QUERY = '(max-width: 767.98px)'

const matchesQuery = (query: string): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(query).matches

interface FlowLine {
  baseY: number
  amplitude: number
  wavelength: number
  speed: number
  phase: number
  hue: string
  alpha: number
}

interface StarParticle {
  x: number
  y: number
  radius: number
  driftX: number
  driftY: number
  twinkleSpeed: number
  phase: number
}

/**
 * 「长河流光」ambient 画布：正弦流线 + 漂浮星点
 * 设计纪律（写死）：永远退到背景——透明度 ≤0.35、pointer-events-none、
 * prefers-reduced-motion 不渲染、页面隐藏暂停、移动端 30fps 节流。
 */
const RiverCanvas = ({ className, lines = 5, particles = 42 }: RiverCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [reducedMotion] = useState(() => matchesQuery(REDUCED_MOTION_QUERY))

  useEffect(() => {
    if (reducedMotion) return undefined

    const canvas = canvasRef.current
    // jsdom 等无 2d 上下文环境直接跳过绘制
    const context = canvas?.getContext?.('2d')
    if (!canvas || !context) return undefined

    const isMobile = matchesQuery(MOBILE_QUERY)
    const frameInterval = isMobile ? 1000 / 30 : 0
    let animationFrame = 0
    let lastFrameAt = 0
    let width = 0
    let height = 0

    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const flowLines: FlowLine[] = Array.from({ length: lines }, (_, index) => ({
      baseY: 0.25 + (index / Math.max(lines - 1, 1)) * 0.55,
      amplitude: 12 + (index % 3) * 8,
      wavelength: 0.9 + index * 0.25,
      speed: 0.00012 + index * 0.00003,
      phase: index * 1.7,
      hue: index % 2 === 0 ? lanColors[500] : lanColors[300],
      alpha: 0.1 + (index % 3) * 0.05,
    }))

    const stars: StarParticle[] = Array.from({ length: particles }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: 0.6 + Math.random() * 1.4,
      driftX: (Math.random() - 0.5) * 0.00006,
      driftY: -(0.00004 + Math.random() * 0.0001),
      twinkleSpeed: 0.001 + Math.random() * 0.002,
      phase: Math.random() * Math.PI * 2,
    }))

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height)

      // 流线：正弦长河，缓慢向右流动
      for (const line of flowLines) {
        context.beginPath()
        const step = 8
        for (let x = -step; x <= width + step; x += step) {
          const progress = x / Math.max(width, 1)
          const y =
            line.baseY * height +
            Math.sin(progress * Math.PI * 2 * line.wavelength + line.phase + time * line.speed) *
              line.amplitude
          if (x === -step) {
            context.moveTo(x, y)
          } else {
            context.lineTo(x, y)
          }
        }
        context.strokeStyle = line.hue
        context.globalAlpha = Math.min(line.alpha, 0.35)
        context.lineWidth = 1.2
        context.stroke()
      }

      // 星点：缓慢上升、闪烁，流出边界回到底部
      for (const star of stars) {
        star.x = (star.x + star.driftX + 1) % 1
        star.y = (star.y + star.driftY + 1) % 1
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(star.phase + time * star.twinkleSpeed))
        context.beginPath()
        context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2)
        context.fillStyle = lanColors[100]
        context.globalAlpha = Math.min(0.3 * twinkle, 0.35)
        context.fill()
      }

      context.globalAlpha = 1
    }

    const loop = (time: number) => {
      if (frameInterval > 0 && time - lastFrameAt < frameInterval) {
        animationFrame = requestAnimationFrame(loop)
        return
      }
      lastFrameAt = time
      draw(time)
      animationFrame = requestAnimationFrame(loop)
    }

    const start = () => {
      cancelAnimationFrame(animationFrame)
      animationFrame = requestAnimationFrame(loop)
    }

    const stop = () => cancelAnimationFrame(animationFrame)

    const handleVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        start()
      }
    }

    start()
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      stop()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [reducedMotion, lines, particles])

  // reduced-motion：不渲染 canvas，由外层渐变兜底
  if (reducedMotion) {
    return null
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        // 透明底：让外层「夜航」渐变透出，流线与星点浮在其上
        background: 'transparent',
      }}
    />
  )
}

export default RiverCanvas
