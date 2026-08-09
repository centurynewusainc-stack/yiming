import type { ComponentType } from 'react'
import {
  Coins,
  CreditCard,
  MessageCircle,
  UsersRound,
  UserRound,
} from 'lucide-react'
import { getAllGames } from '../../games'
import type { PreloadComponentKey } from '../../utils/preload'
import { releaseCapabilities } from '../../core/releaseCapabilities'
import { productNavigation } from '../../portals/productNavigation'

/**
 * 三壳（BottomTab/Rail/Sidebar）同源的导航配置
 * 设计文档：docs/superpowers/specs/2026-07-23-frontend-redesign-river-steps-v1-design.md
 */

/** 兼容 LucideIcon 与游戏注册表的 icon 组件类型 */
export type ShellNavIcon = ComponentType<{
  size?: number | string
  className?: string
  strokeWidth?: number | string
}>

export interface ShellNavItem {
  to: string
  icon: ShellNavIcon
  label: string
  preloadKey?: PreloadComponentKey
}

/** 主路径导航：与产品主流程同源，顺序即底部 Tab / Rail 顺序 */
export const primaryNavItems: ShellNavItem[] = [
  ...productNavigation.map(({ to, icon, label }) => ({ to, icon, label })),
  { to: '/consultation/new', icon: MessageCircle, label: '问一件事' },
  { to: '/profile', icon: UserRound, label: '我的档案' },
  ...(releaseCapabilities.community ? [{ to: '/community', icon: UsersRound, label: '主题交流' }] : []),
  ...(releaseCapabilities.billing ? [{ to: '/pricing', icon: CreditCard, label: '付费方案' }] : []),
]

const PRELOAD_KEY_BY_PATH: Record<string, PreloadComponentKey> = {
  '/liuyao': 'liuyao',
  '/qimen': 'qimen',
  '/bazi': 'bazi',
  '/forecast/timeline': 'lifekline',
  '/palmistry': 'palmistry',
  '/zhougong': 'zhougong',
}

const candidateChartPaths = new Set(['/ziwei', '/astrology', '/human-design'])

/** 术法工具导航：来自游戏注册表（已过滤隐藏项并排序） */
export const getGameNavItems = (): ShellNavItem[] =>
  getAllGames()
    .filter((game) => game.path !== '/lifekline')
    .filter((game) => releaseCapabilities.candidateCharts || !candidateChartPaths.has(game.path))
    .map((game) => ({
    to: game.path,
    // Game.icon 声明为 ComponentType<{ size?: number }>，壳层统一按 ShellNavIcon 渲染
    icon: (game.icon ?? Coins) as ShellNavIcon,
    label: game.name,
    preloadKey: PRELOAD_KEY_BY_PATH[game.path],
  }))

/** 激活判定：与原 Sidebar.isNavActive 同源 */
export const isShellNavActive = (pathname: string, to: string): boolean => {
  if (to === '/') {
    return pathname === '/'
  }

  if (to === '/records') {
    return pathname === '/records' || pathname.startsWith('/records/')
  }

  if (to === '/consultation/new') {
    return pathname === '/consultation/new' || pathname.startsWith('/consultation/')
  }

  if (to === '/destiny') return pathname === '/destiny' || /^\/(bazi|ziwei|astrology|human-design)$/.test(pathname)
  if (to === '/forecast') return pathname === '/forecast' || pathname.startsWith('/forecast/') || pathname === '/lifekline' || pathname === '/time'
  if (to === '/advisor/conversations') return pathname === '/advisor' || pathname.startsWith('/advisor/conversations')
  if (to === '/advisor/career') return pathname === '/advisor/career'
  if (to === '/advisor/relationship') return pathname === '/advisor/relationship'
  if (to === '/community') return pathname === '/community' || pathname.startsWith('/community/')

  return pathname === to
}
