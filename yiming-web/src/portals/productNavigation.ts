import {
  Archive,
  BriefcaseBusiness,
  Heart,
  Home,
  MessageCircle,
  Orbit,
  TrendingUp,
} from 'lucide-react'

export const productNavigation = [
  { to: '/', label: '首页', icon: Home },
  { to: '/destiny', label: '命盘解读', icon: Orbit },
  { to: '/forecast', label: '流年分析', icon: TrendingUp },
  { to: '/advisor/career', label: '职业顾问', icon: BriefcaseBusiness },
  { to: '/advisor/relationship', label: '情感咨询', icon: Heart },
  { to: '/advisor/conversations', label: '命运咨询', icon: MessageCircle },
  { to: '/records', label: '咨询档案', icon: Archive },
] as const

export const publicPreviewNavigation = productNavigation.slice(0, 6)

export const isProductNavigationActive = (pathname: string, to: string) => {
  if (to === '/') return pathname === '/'
  if (to === '/destiny') return pathname === '/destiny' || /^\/(bazi|ziwei|astrology|human-design)/.test(pathname)
  if (to === '/forecast') return pathname === '/forecast' || pathname.startsWith('/forecast/') || pathname === '/lifekline' || pathname === '/time'
  if (to === '/advisor/conversations') return pathname === '/advisor' || pathname.startsWith('/advisor/conversations') || pathname.startsWith('/consultation/')
  if (to === '/records') return pathname === '/records' || pathname.startsWith('/records/')
  return pathname === to
}
