import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Settings, Star } from 'lucide-react'
import { useSettings, useUI } from '../../core/store'
import { getGameNavItems, isShellNavActive, primaryNavItems, type ShellNavItem } from '../shell/navConfig'
import { SettingsModal } from '../common/SettingsModal'
import { preloadAllGames, preloadComponent } from '../../utils/preload'
import type { PreloadComponentKey } from '../../utils/preload'

interface SidebarProps {
  className?: string
}

const getPreloadKey = (path: string): PreloadComponentKey | undefined => {
  const pathMap: Record<string, PreloadComponentKey> = {
    '/liuyao': 'liuyao',
    '/qimen': 'qimen',
    '/bazi': 'bazi',
    '/forecast/timeline': 'lifekline',
    '/palmistry': 'palmistry',
    '/zhougong': 'zhougong',
  }
  return pathMap[path]
}

function MenuLabel({ children, collapsed }: { children: string; collapsed: boolean }) {
  if (collapsed) return <span className="sr-only">{children}</span>
  return <span className="px-3 pb-2 pt-5 text-[10px] font-black tracking-[0.24em] text-[#938D84]">{children}</span>
}

function SidebarLink({
  item,
  collapsed,
  active,
  featured = false,
}: {
  item: ShellNavItem
  collapsed: boolean
  active: boolean
  featured?: boolean
}) {
  const { clearError } = useUI()
  const ref = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (!item.preloadKey || !ref.current) return undefined
    const node = ref.current
    const handleMouseEnter = () => preloadComponent(item.preloadKey as PreloadComponentKey)
    node.addEventListener('mouseenter', handleMouseEnter, { once: true })
    return () => node.removeEventListener('mouseenter', handleMouseEnter)
  }, [item.preloadKey])

  const Icon = item.icon
  return (
    <Link
      ref={ref}
      to={item.to}
      onClick={clearError}
      title={collapsed ? item.label : undefined}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition ${
        featured
          ? 'bg-[#C55220] text-white shadow-[5px_5px_0_rgba(197,82,32,0.15)] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none'
          : active
            ? 'bg-[#E9E3D6] text-[#C55220]'
            : 'text-[#5B5960] hover:bg-[#EEE9DE] hover:text-[#17171B]'
      } ${collapsed ? 'justify-center px-0' : ''}`}
    >
      {active && !featured ? <span className="absolute left-0 h-5 w-0.5 rounded-full bg-[#C55220]" /> : null}
      <Icon size={18} strokeWidth={active || featured ? 2.5 : 2} />
      {!collapsed ? <span>{item.label}</span> : null}
      {!collapsed && featured ? <span className="ml-auto text-[10px] font-black tracking-wider text-white/70">START</span> : null}
    </Link>
  )
}

const Sidebar = ({ className }: SidebarProps) => {
  const location = useLocation()
  const { settings, toggleSidebar } = useSettings()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const collapsed = settings.sidebarCollapsed
  const games = getGameNavItems().map((item) => ({ ...item, preloadKey: item.preloadKey ?? getPreloadKey(item.to) }))
  const homeItem = primaryNavItems.find((item) => item.to === '/')!
  const consultationItem = primaryNavItems.find((item) => item.to === '/consultation/new')!
  const libraryItems = primaryNavItems.filter((item) => ['/records', '/forecast', '/advisor/conversations', '/community', '/profile', '/pricing'].includes(item.to))

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => preloadAllGames())
      else globalThis.setTimeout(() => preloadAllGames(), 100)
    }, 2000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      <motion.aside
        layout
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-black/10 bg-[#F6F3EC] ${className ?? ''}`}
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <header className={`flex h-[76px] shrink-0 items-center border-b border-black/10 ${collapsed ? 'justify-center' : 'justify-between px-4'}`}>
          {!collapsed ? (
            <Link to="/" className="flex items-center gap-3 font-serif text-xl font-black tracking-[-0.04em] text-[#17171B]">
              <span className="flex h-8 w-8 items-center justify-center bg-[#17171B] text-[#F6F3EC]"><Star size={15} fill="currentColor" /></span>
              AI易明
            </Link>
          ) : <span className="flex h-8 w-8 items-center justify-center bg-[#17171B] text-[#F6F3EC]"><Star size={15} fill="currentColor" /></span>}
          <button type="button" onClick={toggleSidebar} aria-label={collapsed ? '展开侧边栏' : '折叠侧边栏'} className="flex h-9 w-9 items-center justify-center rounded-lg text-[#77747A] transition hover:bg-[#EEE9DE] hover:text-[#17171B]">
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </header>

        <nav aria-label="主导航" className="flex-1 overflow-y-auto px-3 pb-4">
          <MenuLabel collapsed={collapsed}>开始咨询</MenuLabel>
          <SidebarLink item={consultationItem} collapsed={collapsed} active={isShellNavActive(location.pathname, consultationItem.to)} featured />

          <MenuLabel collapsed={collapsed}>我的易明</MenuLabel>
          <div className="space-y-1">
            <SidebarLink item={homeItem} collapsed={collapsed} active={isShellNavActive(location.pathname, homeItem.to)} />
            {libraryItems.map((item) => <SidebarLink key={item.to} item={item} collapsed={collapsed} active={isShellNavActive(location.pathname, item.to)} />)}
          </div>

          <MenuLabel collapsed={collapsed}>术数工具</MenuLabel>
          <div className="space-y-1">
            {games.map((item) => <SidebarLink key={item.to} item={item} collapsed={collapsed} active={isShellNavActive(location.pathname, item.to)} />)}
          </div>
        </nav>

        <div className="shrink-0 border-t border-black/10 p-3">
          <button type="button" onClick={() => setSettingsOpen(true)} title={collapsed ? '设置' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-bold text-[#5B5960] transition hover:bg-[#EEE9DE] hover:text-[#17171B] ${collapsed ? 'justify-center px-0' : ''}`}>
            <Settings size={18} />
            {!collapsed ? '设置' : <span className="sr-only">设置</span>}
          </button>
        </div>
      </motion.aside>
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}

export default Sidebar
