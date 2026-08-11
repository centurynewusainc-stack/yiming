import { useState } from 'react'
import { ExternalLink, Menu, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import DestinyIcon from '../components/ambient/DestinyIcon'
import { publicPreview } from '../core/publicPreview'
import { isProductNavigationActive, publicPreviewNavigation } from './productNavigation'
import './productHeader.css'

export const PublicPreviewHeader = () => {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="product-header product-header--preview">
      <Link to="/" className="product-header__brand" aria-label="AI Destiny OS 首页">
        <span className="product-header__mark" aria-hidden="true"><DestinyIcon variant="brand" /></span>
        <span>AI Destiny OS</span>
      </Link>
      <nav className="product-header__nav" aria-label="产品功能导航">
        {publicPreviewNavigation.map((item) => {
          const active = isProductNavigationActive(location.pathname, item.to)
          return (
            <Link key={item.to} to={item.to} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="product-header__actions">
        <span className="product-header__preview-badge">历史人物案例 · 只读技术预览</span>
        <a className="product-header__upgrade" href={publicPreview.repositoryUrl} target="_blank" rel="noreferrer">
          <ExternalLink size={16} />查看源码
        </a>
        <button
          type="button"
          className="product-header__icon product-header__menu-button"
          aria-label={menuOpen ? '关闭导航' : '打开导航'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen ? (
        <nav className="product-header__mobile-nav" aria-label="移动端产品功能导航">
          {publicPreviewNavigation.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={isProductNavigationActive(location.pathname, to) ? 'is-active' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={16} />{label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  )
}

export const ProductHeader = PublicPreviewHeader
export default PublicPreviewHeader
