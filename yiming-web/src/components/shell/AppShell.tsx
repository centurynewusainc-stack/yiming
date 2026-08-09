import type { ReactNode } from 'react'
import BottomTabShell from './BottomTabShell'
import RailShell from './RailShell'
import { useShellMode } from './useMediaQuery'
import { useLocation } from 'react-router-dom'

interface AppShellProps {
  children: ReactNode
}

/**
 * 「长河 · 拾级」三态壳调度（断点写死：mobile <768 / pad 768–1279 / pc ≥1280）
 * - mobile：BottomTabShell（顶栏 + 底部四 Tab + ☰ 抽屉）
 * - pad：RailShell（72px 图标 Rail + ☰ 抽屉）
 * - pc：原 Sidebar（256/80 折叠）+ 内容左边距
 */
const AppShell = ({ children }: AppShellProps) => {
  const mode = useShellMode()
  const location = useLocation()

  if (location.pathname === '/' && mode === 'mobile') return <BottomTabShell>{children}</BottomTabShell>
  if (location.pathname === '/' && mode === 'pad') return <RailShell>{children}</RailShell>
  if (location.pathname === '/') return <>{children}</>

  if (mode === 'mobile') {
    return <BottomTabShell>{children}</BottomTabShell>
  }

  if (mode === 'pad') {
    return <RailShell>{children}</RailShell>
  }

  return <>{children}</>
}

export default AppShell
