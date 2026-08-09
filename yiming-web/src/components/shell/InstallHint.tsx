import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { dismissInstallHint, isInstallHintDismissedRecently } from './installHintStorage'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const isIOSDevice = (): boolean =>
  typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

const isStandaloneDisplay = (): boolean => {
  if (typeof window === 'undefined') return false
  const iosStandalone = (navigator as { standalone?: boolean }).standalone === true
  const mediaStandalone =
    typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
  return iosStandalone || mediaStandalone
}

/** 「把易明放到桌面」安装引导卡：Android 走 beforeinstallprompt，iOS 给手动指引；7 天抑制 */
const InstallHint = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const [iosGuide, setIosGuide] = useState(false)

  useEffect(() => {
    if (isStandaloneDisplay() || isInstallHintDismissedRecently()) return undefined

    if (isIOSDevice()) {
      setIosGuide(true)
      setVisible(true)
      return undefined
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
      setVisible(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  if (!visible) return null

  const dismiss = () => {
    dismissInstallHint()
    setVisible(false)
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return
    try {
      await deferredPrompt.prompt()
      await deferredPrompt.userChoice.catch(() => undefined)
    } finally {
      setDeferredPrompt(null)
      setVisible(false)
    }
  }

  return (
    <section
      aria-label="安装易明到桌面"
      className="fixed inset-x-3 z-40 rounded-2xl border border-lan-700/60 bg-void-900/95 p-4 shadow-xl shadow-lan-900/40 backdrop-blur"
      style={{ bottom: 'calc(72px + env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-xi-500/15 text-xi-400">
          <Download size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-white">把易明放到桌面</p>
          <p className="mt-1 text-sm leading-6 text-[#BBBBBB]">
            {iosGuide
              ? '用 Safari 打开分享菜单，选择「添加到主屏幕」，长河与台阶随问随在。'
              : '安装后离线也能打开档案，随问随在。'}
          </p>
          <div className="mt-3 flex gap-2">
            {iosGuide ? (
              <button
                type="button"
                onClick={dismiss}
                className="rounded-xl bg-xi-500 px-4 py-2 text-sm font-bold text-black"
              >
                知道了
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleInstall()}
                className="rounded-xl bg-xi-500 px-4 py-2 text-sm font-bold text-black"
              >
                放到桌面
              </button>
            )}
            <button
              type="button"
              onClick={dismiss}
              aria-label="暂不安装"
              className="inline-flex items-center gap-1 rounded-xl border border-void-750 px-4 py-2 text-sm font-semibold text-[#AAAAAA]"
            >
              <X size={14} />
              暂不
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default InstallHint
