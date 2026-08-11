import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'

import { getDefaultServerUrl } from '../../utils/url'

interface MarqueePayload {
  enabled: boolean
  message: string
  updateTime: number
}

interface MarqueeNotificationProps {
  apiBaseUrl?: string
}

const MAX_ATTEMPTS = 10
const VISIBLE_FOR_MS = 20_000

export function MarqueeNotification({ apiBaseUrl = getDefaultServerUrl() }: MarqueeNotificationProps) {
  const [attempt, setAttempt] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (attempt >= MAX_ATTEMPTS) return
    let cancelled = false
    let hideTimer: ReturnType<typeof setTimeout> | undefined

    const delay = 60_000 * (2 ** attempt)
    const requestTimer = setTimeout(async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/marquee`)
        if (!response.ok) throw new Error(`Marquee request failed: ${response.status}`)
        const payload = await response.json() as MarqueePayload
        const nextMessage = payload.enabled ? payload.message.trim() : ''
        if (!cancelled && nextMessage) {
          setMessage(nextMessage)
          hideTimer = setTimeout(() => setMessage(''), VISIBLE_FOR_MS)
        }
      } catch {
        // 公告是非关键能力，离线或服务未启用时保持静默。
      } finally {
        if (!cancelled) setAttempt((value) => value + 1)
      }
    }, delay)

    return () => {
      cancelled = true
      clearTimeout(requestTimer)
      if (hideTimer) clearTimeout(hideTimer)
    }
  }, [apiBaseUrl, attempt])

  return (
    <AnimatePresence>
      {message ? (
        <motion.aside
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-20 z-[9998] flex justify-center px-4"
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
        >
          <div className="pointer-events-auto relative w-full max-w-3xl overflow-hidden rounded-lg border border-amber-300/25 bg-slate-950/90 px-5 py-3 shadow-2xl backdrop-blur-xl">
            <motion.p
              className="whitespace-nowrap text-sm font-medium tracking-wide text-amber-200"
              initial={{ x: '100%' }}
              animate={{ x: '-100%' }}
              transition={{ duration: 15, ease: 'linear' }}
              onAnimationComplete={() => setMessage('')}
            >
              <span aria-hidden="true">✦</span> {message} <span aria-hidden="true">✦</span>
            </motion.p>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-slate-950 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-slate-950 to-transparent" />
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}

export default MarqueeNotification
