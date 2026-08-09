import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, Settings } from 'lucide-react'
import DestinyIcon from '../ambient/DestinyIcon'
import { SettingsModal } from '../common/SettingsModal'
import NavDrawer from './NavDrawer'
import { getGameNavItems, isShellNavActive, primaryNavItems } from './navConfig'

interface RailShellProps {
  children: ReactNode
}

/** Pad 壳（768–1279）：72px 图标 Rail + ☰ 抽屉；触控目标 ≥44px */
const RailShell = ({ children }: RailShellProps) => {
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const gameNavItems = getGameNavItems()

  const renderRailItem = (to: string, Icon: typeof primaryNavItems[number]['icon'], label: string) => {
    const active = isShellNavActive(location.pathname, to)
    return (
      <Link
        key={to}
        to={to}
        title={label}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
          active
            ? 'border-l-2 border-[var(--color-accent)] bg-[var(--color-paper-3)] text-[var(--color-accent)]'
            : 'text-[var(--color-ink-2)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]'
        }`}
      >
        <Icon size={20} />
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      <nav
        aria-label="主导航"
        className="destiny-rail fixed left-0 top-0 z-40 flex h-screen w-[76px] flex-col items-center px-2 py-3 backdrop-blur-xl"
      >
        <div className="mb-2 flex flex-col items-center gap-1">
          <span className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[var(--color-accent)]" aria-hidden="true">
            <DestinyIcon variant="brand" className="h-7 w-7" />
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="打开全部导航"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
          >
            <Menu size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-1">
          {primaryNavItems.map((item) => renderRailItem(item.to, item.icon, item.label))}
        </div>

        <div className="my-3 w-8 border-t border-[var(--color-rule-cool)]" aria-hidden="true" />

        <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {gameNavItems.map((item) => renderRailItem(item.to, item.icon, item.label))}
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="设置"
          aria-label="设置"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
        >
          <Settings size={20} />
        </button>
      </nav>

      <div className="ml-[76px]">{children}</div>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}

export default RailShell
