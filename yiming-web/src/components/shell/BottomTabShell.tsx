import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, FolderOpen, Home, Menu, Plus, UserRound } from 'lucide-react'
import DestinyIcon from '../ambient/DestinyIcon'
import { SettingsModal } from '../common/SettingsModal'
import InstallHint from './InstallHint'
import NavDrawer from './NavDrawer'
import { isShellNavActive } from './navConfig'
import { serifFontFamily } from '../../styles/designTokens'

interface BottomTabShellProps {
  children: ReactNode
}

/**
 * 手机壳（<768）：顶部宋体字标 + 底部五 Tab
 * 问事 = 中央凸起曦金圆钮（「点一盏灯」）；术法工具收进 ☰ 抽屉
 */
const BottomTabShell = ({ children }: BottomTabShellProps) => {
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const tabs = [
    { to: '/', label: '首页', icon: Home },
    { to: '/forecast', label: '流年', icon: CalendarDays },
    { to: '/consultation/new', label: '问事', icon: Plus },
    { to: '/records', label: '记录', icon: FolderOpen },
    { to: '/profile', label: '我的', icon: UserRound },
  ] as const

  const renderTab = (tab: (typeof tabs)[number]) => {
    const active = isShellNavActive(location.pathname, tab.to)
    const Icon = tab.icon

    if (tab.to === '/consultation/new') {
      return (
        <Link
          key={tab.to}
          to={tab.to}
          aria-label="问一件事"
          aria-current={active ? 'page' : undefined}
          className="flex flex-col items-center justify-center"
        >
          <span
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-lg shadow-black/30 ring-4 ring-[var(--color-paper)] transition-transform active:scale-95"
          >
            <Icon size={26} strokeWidth={2.5} />
          </span>
           <span className={`mt-1 text-[11px] font-semibold ${active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-2)]'}`}>
            {tab.label}
          </span>
        </Link>
      )
    }

    return (
      <Link
        key={tab.to}
        to={tab.to}
        aria-current={active ? 'page' : undefined}
        className="flex min-h-[48px] flex-col items-center justify-center gap-0.5"
      >
         <Icon size={20} className={active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-2)]'} />
         <span className={`text-[11px] font-semibold ${active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-2)]'}`}>
          {tab.label}
        </span>
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      {/* 顶栏：宋体字标 + ☰ 全量导航 */}
      <header
        className="destiny-mobile-header fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-4 backdrop-blur-xl"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <Link
          to="/"
          className="flex items-center gap-2 text-lg font-black text-[var(--color-ink)]"
          style={{ fontFamily: serifFontFamily }}
        >
          <DestinyIcon variant="brand" className="h-7 w-7 text-[var(--color-accent)]" />易明
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="打开全部导航"
          className="rounded-lg p-2 text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
        >
          <Menu size={20} />
        </button>
      </header>

      <div
        className="pt-14"
        style={{ paddingBottom: 'calc(72px + env(safe-area-inset-bottom))' }}
      >
        {children}
      </div>

      {/* 底部 Tab：首页 / 运势 / 问事 / 记录 / 我的 */}
      <nav
        aria-label="主导航"
        className="destiny-mobile-tabs fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 px-2 backdrop-blur-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {tabs.map(renderTab)}
      </nav>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <InstallHint />
    </div>
  )
}

export default BottomTabShell
