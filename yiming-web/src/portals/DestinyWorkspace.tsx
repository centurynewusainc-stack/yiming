import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { ProductHeader } from '@runtime-product-header'
import './destinyWorkspace.css'
import './portalLuxury.css'

export const DestinyWorkspace = ({ children, tone = 'gold', pageClassName = '' }: { children: ReactNode; tone?: 'gold' | 'violet' | 'rose' | 'cyan'; pageClassName?: string }) => {
  return (
    <main className={`portal-page ${pageClassName}`.trim()} data-portal-tone={tone}>
      <ProductHeader />
      <div className="portal-page__inner">
        {children}
      </div>
      <footer className="portal-page__oracle" aria-label="AI Destiny OS 寄语">
        <p>星辰照见天时 · 一念择路，万象成途 · 命由心生</p>
      </footer>
    </main>
  )
}

export const PortalVisual = ({ src, label, eager = false }: { src: string; label: string; eager?: boolean }) => (
  <figure className="portal-visual">
    <img src={src} alt="" width="1280" height="1280" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />
    <figcaption>{label}</figcaption>
  </figure>
)

export const PortalSectionTitle = ({ title, note, action }: { title: string; note?: string; action?: ReactNode }) => (
  <header className="portal-section-title">
    <div><h2>{title}</h2>{note ? <p>{note}</p> : null}</div>
    {action ? <div className="portal-section-title__action">{action}</div> : null}
  </header>
)

export const PortalPageTitle = ({ title, note, icon }: { title: string; note: string; icon?: ReactNode }) => (
  <header className="portal-page-title"><span>{icon ?? <Sparkles />}</span><div><h1>{title}</h1><p>{note}</p></div></header>
)

export const PortalEmpty = ({ title, body, action }: { title: string; body: string; action?: ReactNode }) => (
  <div className="portal-empty"><span aria-hidden="true"><Sparkles /></span><div><h3>{title}</h3><p>{body}</p></div>{action}</div>
)
