const API_PORT = '3001'
const LOCAL_FALLBACK = `http://127.0.0.1:${API_PORT}`

export function getDynamicServerUrl(): string {
  const location = globalThis.window?.location
  if (!location) return LOCAL_FALLBACK
  const protocol = location.protocol === 'https:' ? 'https:' : 'http:'
  return `${protocol}//${location.hostname}:${API_PORT}`
}

export function getDefaultServerUrl(): string {
  return typeof window === 'undefined' ? LOCAL_FALLBACK : getDynamicServerUrl()
}
