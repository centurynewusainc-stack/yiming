export const INSTALL_HINT_DISMISS_KEY = 'yiming-install-hint-dismissed-at'
const SUPPRESS_MS = 7 * 24 * 60 * 60 * 1000 // 7 天不再提示

const getStorage = (): Storage | null => (typeof localStorage === 'undefined' ? null : localStorage)

export const isInstallHintDismissedRecently = (now = Date.now()): boolean => {
  const storage = getStorage()
  const raw = storage?.getItem(INSTALL_HINT_DISMISS_KEY)
  if (!raw) return false
  const dismissedAt = Number(raw)
  return Number.isFinite(dismissedAt) && now - dismissedAt < SUPPRESS_MS
}

export const dismissInstallHint = (): void => {
  getStorage()?.setItem(INSTALL_HINT_DISMISS_KEY, String(Date.now()))
}
