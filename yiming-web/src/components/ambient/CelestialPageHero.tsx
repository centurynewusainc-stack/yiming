import type { ReactNode } from 'react'
import DestinyIcon, { type DestinyIconVariant } from './DestinyIcon'
import './celestialPageHero.css'

type CelestialHeroVariant = 'chart' | 'time' | 'oracle' | 'archive'

interface CelestialPageHeroProps {
  variant: CelestialHeroVariant
  icon: DestinyIconVariant
  eyebrow: string
  title: string
  description: string
  visualLabel: string
  action?: ReactNode
  facts?: Array<{ label: string; value: string }>
  children?: ReactNode
  className?: string
}

const VISUALS: Record<CelestialHeroVariant, string> = {
  chart: '/secondary/celestial-chart-instrument.jpg',
  time: '/secondary/celestial-almanac.jpg',
  oracle: '/secondary/celestial-oracle-archive.jpg',
  archive: '/secondary/celestial-oracle-archive.jpg',
}

const CelestialPageHero = ({
  variant,
  icon,
  eyebrow,
  title,
  description,
  visualLabel,
  action,
  facts = [],
  children,
  className = '',
}: CelestialPageHeroProps) => (
  <section className={`celestial-page-hero celestial-page-hero--${variant} ${className}`}>
    <div className="celestial-page-hero__copy">
      <div className="celestial-page-hero__mark" aria-hidden="true"><DestinyIcon variant={icon} /></div>
      <p className="celestial-page-hero__eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="celestial-page-hero__lede">{description}</p>
      {children ? <div className="celestial-page-hero__context">{children}</div> : null}
      {action ? <div className="celestial-page-hero__action">{action}</div> : null}
      {facts.length ? (
        <dl className="celestial-page-hero__facts">
          {facts.map((fact) => <div key={`${fact.label}:${fact.value}`}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
        </dl>
      ) : null}
    </div>
    <figure className="celestial-page-hero__visual" aria-label={visualLabel}>
      <img src={VISUALS[variant]} alt="" width="1536" height="1024" fetchPriority="high" />
      <span className="celestial-page-hero__orbit" aria-hidden="true" />
      <figcaption>{visualLabel}</figcaption>
    </figure>
  </section>
)

export default CelestialPageHero
