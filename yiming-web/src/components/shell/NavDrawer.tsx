import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Settings, X } from 'lucide-react'
import DestinyIcon from '../ambient/DestinyIcon'
import { getGameNavItems, isShellNavActive, primaryNavItems } from './navConfig'
import { serifFontFamily } from '../../styles/designTokens'

interface NavDrawerProps {
  open: boolean
  onClose: () => void
  onOpenSettings: () => void
}

/** Rail / 手机壳共用的全量导航抽屉（含术法工具与设置） */
const NavDrawer = ({ open, onClose, onOpenSettings }: NavDrawerProps) => {
  const location = useLocation()
  const gameNavItems = getGameNavItems()

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const renderItem = (to: string, Icon: typeof primaryNavItems[number]['icon'], label: string, featured = false) => {
    const active = isShellNavActive(location.pathname, to)
    return (
      <Link
        key={to}
        to={to}
        onClick={onClose}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
          className={`relative flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-3 text-base font-bold transition-colors ${
           featured
             ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.28)]'
             : active
               ? 'border-l-2 border-[var(--color-accent)] bg-[var(--color-paper-3)] text-[var(--color-ink)]'
               : 'text-[var(--color-ink-2)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]'
         }`}
      >
        <Icon size={20} className={featured ? 'text-[var(--color-accent-ink)]' : active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-2)]'} />
        {label}
        {featured ? <span className="ml-auto text-[10px] tracking-wider text-white/70">START</span> : null}
      </Link>
    )
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="nav-drawer-overlay"
          className="fixed inset-0 z-50 bg-[#070811]/75 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.nav
            key="nav-drawer-panel"
            aria-label="全部导航"
            className="absolute left-0 top-0 flex h-full w-[min(88vw,340px)] flex-col border-r border-[var(--color-rule-cool)] bg-[var(--color-paper)]"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--color-rule-cool)] px-5 py-4">
              <span className="flex items-center gap-2 text-lg font-black text-[var(--color-ink)]" style={{ fontFamily: serifFontFamily }}>
                <DestinyIcon variant="brand" className="h-7 w-7 text-[var(--color-accent)]" />易明
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭导航"
                 className="rounded-lg p-2 text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <div className="px-2 pb-2 pt-1 text-[10px] font-black tracking-[0.24em] text-[var(--color-ink-2)]">开始咨询</div>
              <div className="space-y-1">
                {primaryNavItems.filter((item) => item.to === '/consultation/new').map((item) => renderItem(item.to, item.icon, item.label, true))}
              </div>

              <div className="px-2 pb-2 pt-6 text-[10px] font-black tracking-[0.24em] text-[var(--color-ink-2)]">我的易明</div>
              <div className="space-y-1">
                {primaryNavItems.filter((item) => item.to !== '/consultation/new').map((item) => renderItem(item.to, item.icon, item.label))}
              </div>

               <div className="mx-2 my-5 border-t border-[var(--color-rule-cool)] pt-4 text-xs font-bold tracking-[0.2em] text-[var(--color-accent)]">
                术数工具
              </div>
              <div className="space-y-1">
                {gameNavItems.map((item) => renderItem(item.to, item.icon, item.label))}
              </div>
            </div>

             <div className="border-t border-[var(--color-rule-cool)] p-3">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenSettings()
                }}
                 className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 py-3 text-base font-medium text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
              >
                 <Settings size={20} className="text-[var(--color-accent)]" />
                设置
              </button>
            </div>
          </motion.nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export default NavDrawer
