import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

interface TypewriterTextProps {
  text: string
  speed?: number
  className?: string
  showCursor?: boolean
  isStreaming?: boolean
}

export default function TypewriterText({
  text,
  speed = 50,
  className = '',
  showCursor = true,
  isStreaming = false,
}: TypewriterTextProps) {
  const [visibleLength, setVisibleLength] = useState(isStreaming ? text.length : 0)

  useEffect(() => {
    if (isStreaming) {
      setVisibleLength(text.length)
      return
    }
    setVisibleLength(0)
  }, [isStreaming, text])

  useEffect(() => {
    if (isStreaming || visibleLength >= text.length) return
    const timer = window.setTimeout(
      () => setVisibleLength((length) => Math.min(length + 1, text.length)),
      Math.max(0, speed),
    )
    return () => window.clearTimeout(timer)
  }, [isStreaming, speed, text.length, visibleLength])

  return (
    <div className={className}>
      <span className="whitespace-pre-wrap leading-relaxed">{text.slice(0, visibleLength)}</span>
      {showCursor ? (
        <motion.span
          aria-hidden="true"
          className="ml-1 font-bold text-[#efc16d]"
          animate={{ opacity: [1, 0.15, 1] }}
          transition={{ duration: 1.2, repeat: Number.POSITIVE_INFINITY }}
        >
          |
        </motion.span>
      ) : null}
    </div>
  )
}
