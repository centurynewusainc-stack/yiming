import { CalendarRange, History, MessageCircle, Route, Sparkles, Sunrise } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { publicPreview } from '../core/publicPreview'
import './productSectionTabs.css'

const sections = {
  forecast: [
    { to: '/forecast', label: '年度流年', note: '逐年岁运', icon: CalendarRange },
    { to: '/forecast/today', label: '今日运势', note: '历书与阶段', icon: Sunrise },
    { to: '/forecast/timeline', label: '人生时间线', note: '长期起伏', icon: Route },
  ],
  advisor: [
    { to: '/advisor/conversations', label: '命运咨询', note: '提问与追问', icon: MessageCircle },
    { to: '/advisor/conversations/workspaces', label: '议题与复盘', note: '长期行动', icon: History },
  ],
} as const

const isActive = (pathname: string, to: string) =>
  to === '/forecast' || to === '/advisor/conversations'
    ? pathname === to
    : pathname === to || pathname.startsWith(`${to}/`)

export const ProductSectionTabs = ({ kind, previewEnabled = publicPreview.enabled }: { kind: keyof typeof sections; previewEnabled?: boolean }) => {
  const location = useLocation()
  const visibleSections = previewEnabled ? sections[kind].slice(0, 1) : sections[kind]

  return (
    <nav className="product-section-tabs" aria-label={kind === 'forecast' ? '流年分析页面' : '命运咨询页面'}>
      <span className="product-section-tabs__sigil" aria-hidden="true"><Sparkles /></span>
      <div className="product-section-tabs__scroll">
        {visibleSections.map(({ to, label, note, icon: Icon }) => {
          const active = isActive(location.pathname, to)
          return (
            <Link key={to} to={to} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
              <Icon aria-hidden="true" />
              <span><strong>{label}</strong><small>{note}</small></span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
