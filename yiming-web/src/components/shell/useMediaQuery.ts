import { useEffect, useState } from 'react'

/** jsdom / SSR 无 matchMedia 时回退默认值 */
const getMatches = (query: string, defaultValue: boolean): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return defaultValue
  }
  return window.matchMedia(query).matches
}

export const useMediaQuery = (query: string, defaultValue = false): boolean => {
  const [matches, setMatches] = useState(() => getMatches(query, defaultValue))

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }

    const mediaQueryList = window.matchMedia(query)
    const handleChange = (event: MediaQueryListEvent) => setMatches(event.matches)

    setMatches(mediaQueryList.matches)
    mediaQueryList.addEventListener('change', handleChange)
    return () => mediaQueryList.removeEventListener('change', handleChange)
  }, [query])

  return matches
}

export type ShellMode = 'mobile' | 'pad' | 'pc'

/** 「长河 · 拾级」断点（写死）：mobile <768 / pad 768–1279 / pc ≥1280 */
export const SHELL_QUERIES = {
  mobile: '(max-width: 767.98px)',
  pad: '(min-width: 768px) and (max-width: 1279.98px)',
  pc: '(min-width: 1280px)',
} as const

export const useShellMode = (): ShellMode => {
  const isMobile = useMediaQuery(SHELL_QUERIES.mobile)
  const isPad = useMediaQuery(SHELL_QUERIES.pad)

  if (isMobile) return 'mobile'
  if (isPad) return 'pad'
  return 'pc'
}
