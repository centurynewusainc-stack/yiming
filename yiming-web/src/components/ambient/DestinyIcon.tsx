import { useId, type SVGProps } from 'react'

export type DestinyIconVariant = 'chart' | 'advisor' | 'profile' | 'fortune' | 'brand'

interface DestinyIconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  variant: DestinyIconVariant
  title?: string
}

const DestinyIcon = ({ variant, title, ...props }: DestinyIconProps) => {
  const rawId = useId().replaceAll(':', '')
  const glowId = `destiny-icon-glow-${rawId}`
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  return (
    <svg viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} {...props}>
      {title ? <title>{title}</title> : null}
      <defs>
        <radialGradient id={glowId} cx="35%" cy="30%">
          <stop offset="0" stopColor="currentColor" stopOpacity=".46" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      {variant === 'chart' ? (
        <g {...common} strokeWidth="1.5">
          <circle cx="24" cy="24" r="19" opacity=".5" />
          <circle cx="24" cy="24" r="13" strokeDasharray="1 3" opacity=".75" />
          <path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M37.4 10.6l-3.5 3.5M14.1 33.9l-3.5 3.5" />
          <path d="M24 15a9 9 0 1 0 0 18c4.4 0 4.4-9 0-9s-4.4-9 0-9Z" />
          <circle cx="24" cy="19.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="24" cy="28.5" r="1" fill="currentColor" stroke="none" />
        </g>
      ) : null}

      {variant === 'advisor' ? (
        <g {...common} strokeWidth="1.5">
          <circle cx="24" cy="24" r="8" fill={`url(#${glowId})`} />
          <ellipse cx="24" cy="24" rx="19" ry="9" transform="rotate(-12 24 24)" opacity=".8" />
          <ellipse cx="24" cy="24" rx="17" ry="6" transform="rotate(18 24 24)" opacity=".4" />
          <path d="m23 17 1.2 3.1 3.3 1.2-3.3 1.2-1.2 3.1-1.2-3.1-3.3-1.2 3.3-1.2L23 17Z" fill="currentColor" stroke="none" />
          <circle cx="39" cy="16" r="1.6" fill="currentColor" stroke="none" />
        </g>
      ) : null}

      {variant === 'profile' ? (
        <g {...common} strokeWidth="1.5">
          <circle cx="24" cy="24" r="19" opacity=".55" />
          <path d="M13 31c5-7 10-12 21-15M15 17c7 1 13 7 18 16" opacity=".55" />
          <circle cx="15" cy="17" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="24" cy="24" r="3.2" fill={`url(#${glowId})`} />
          <circle cx="33" cy="16" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="33" cy="33" r="2" fill="currentColor" stroke="none" />
          <path d="m24 8 .9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9L24 8Z" fill="currentColor" stroke="none" />
        </g>
      ) : null}

      {variant === 'fortune' ? (
        <g {...common} strokeWidth="1.5">
          <rect x="9" y="11" width="30" height="28" rx="5" />
          <path d="M9 19h30M17 7v8M31 7v8" />
          <circle cx="24" cy="28" r="6" opacity=".65" />
          <path d="M24 19v3M24 34v3M15 28h3M30 28h3M17.7 21.7l2.1 2.1M28.2 32.2l2.1 2.1M30.3 21.7l-2.1 2.1M19.8 32.2l-2.1 2.1" />
        </g>
      ) : null}

      {variant === 'brand' ? (
        <g {...common} strokeWidth="1.4">
          <circle cx="24" cy="24" r="18" opacity=".55" />
          <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(-32 24 24)" />
          <path d="M24 6v36M6 24h36" opacity=".35" />
          <circle cx="24" cy="24" r="4" fill={`url(#${glowId})`} />
          <circle cx="37" cy="14" r="1.7" fill="currentColor" stroke="none" />
        </g>
      ) : null}
    </svg>
  )
}

export default DestinyIcon
