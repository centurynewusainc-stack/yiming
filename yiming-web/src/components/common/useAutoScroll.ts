import { useCallback, useEffect, useRef } from 'react'

interface UseAutoScrollOptions {
  isAnalyzing: boolean
  content: string
  contentThreshold?: number
  incrementThreshold?: number
  scrollDelay?: number
}

const smoothScrollToPageEnd = () => {
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
}

export default function useAutoScroll({
  isAnalyzing,
  content,
  contentThreshold = 200,
  incrementThreshold = 50,
  scrollDelay = 200,
}: UseAutoScrollOptions) {
  const contentRef = useRef<HTMLDivElement>(null)
  const observedLength = useRef(0)

  useEffect(() => {
    if (isAnalyzing && content.length === 0) {
      observedLength.current = 0
      return
    }

    const previous = observedLength.current
    const current = content.length
    if (current <= previous) return
    observedLength.current = current

    let timer: ReturnType<typeof setTimeout> | undefined
    if (previous === 0 && content.trim()) {
      timer = setTimeout(() => contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300)
    } else if (isAnalyzing && current > contentThreshold && current - previous > incrementThreshold) {
      timer = setTimeout(smoothScrollToPageEnd, scrollDelay)
    }
    return () => timer && clearTimeout(timer)
  }, [content, contentThreshold, incrementThreshold, isAnalyzing, scrollDelay])

  const scrollToContent = useCallback(() => {
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return { contentRef, scrollToContent, scrollToBottom: smoothScrollToPageEnd }
}
