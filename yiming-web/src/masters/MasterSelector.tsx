import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle, TriangleAlert } from 'lucide-react'
import { motion } from 'framer-motion'
import type { Master } from '../types'
import { fetchMasters, getDefaultMaster } from './service'

interface MasterSelectorProps {
  selectedMaster: Master | null
  onMasterChange: (master: Master) => void
  loading?: boolean
  className?: string
  compact?: boolean
}

type LoadState =
  | { status: 'loading'; advisors: Master[]; message: '' }
  | { status: 'ready'; advisors: Master[]; message: '' }
  | { status: 'error'; advisors: Master[]; message: string }

const cardStyle = (selected: boolean, compact: boolean) => ({
  position: 'relative' as const,
  width: '100%',
  minHeight: compact ? 72 : 86,
  padding: compact ? '12px 42px 12px 14px' : '15px 46px 15px 16px',
  borderRadius: 12,
  border: selected ? '1px solid rgba(242,196,112,.75)' : '1px solid rgba(148,163,184,.18)',
  background: selected
    ? 'radial-gradient(circle at 90% 10%, rgba(162,103,218,.2), transparent 42%), linear-gradient(135deg, rgba(54,39,70,.9), rgba(15,18,31,.96))'
    : 'linear-gradient(135deg, rgba(27,30,44,.88), rgba(10,13,25,.94))',
  boxShadow: selected ? '0 0 0 1px rgba(242,196,112,.08), 0 14px 34px rgba(0,0,0,.3)' : 'inset 0 1px rgba(255,255,255,.025)',
  color: '#f4efe8',
  textAlign: 'left' as const,
  cursor: 'pointer',
})

export function MasterSelector({ selectedMaster, onMasterChange, loading = false, className = '', compact = false }: MasterSelectorProps) {
  const [state, setState] = useState<LoadState>({ status: 'loading', advisors: [], message: '' })
  const initialSelection = useRef(selectedMaster)
  const changeHandler = useRef(onMasterChange)
  changeHandler.current = onMasterChange

  useEffect(() => {
    let active = true
    fetchMasters().then((advisors) => {
      if (!active) return
      setState({ status: 'ready', advisors, message: '' })
      if (!initialSelection.current) {
        const fallback = getDefaultMaster(advisors)
        if (fallback) changeHandler.current(fallback)
      }
    }).catch((error: unknown) => {
      if (!active) return
      setState({ status: 'error', advisors: [], message: error instanceof Error ? error.message : '顾问名录暂时无法读取' })
    })
    return () => { active = false }
  }, [])

  if (state.status === 'loading') {
    return <div aria-label="正在载入顾问名录" className={className} role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 72, color: '#c9c2cc' }}><LoaderCircle aria-hidden size={20} className="animate-spin" />正在载入顾问名录</div>
  }

  if (state.status === 'error') {
    return <div className={className} role="alert" style={{ display: 'flex', gap: 10, padding: 14, borderRadius: 12, color: '#fecaca', border: '1px solid rgba(248,113,113,.28)', background: 'rgba(127,29,29,.14)' }}><TriangleAlert aria-hidden size={20} /><span><strong style={{ display: 'block' }}>顾问名录加载失败</strong><small>{state.message}</small></span></div>
  }

  if (state.advisors.length === 0) {
    return <p className={className} role="status" style={{ margin: 0, padding: 16, textAlign: 'center', color: '#9ca3af' }}>当前没有可选顾问</p>
  }

  return (
    <div className={className} style={{ display: 'grid', gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
      {state.advisors.map((advisor, index) => {
        const selected = selectedMaster?.id === advisor.id
        const disabled = loading
        return (
          <motion.button
            aria-pressed={selected}
            disabled={disabled}
            key={advisor.id}
            onClick={() => { if (!selected) onMasterChange(advisor) }}
            style={{ ...cardStyle(selected, compact), opacity: disabled ? .5 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: disabled ? .5 : 1, y: 0 }}
            transition={{ duration: .2, delay: Math.min(index * .025, .15) }}
            whileHover={disabled ? undefined : { y: -2, borderColor: 'rgba(242,196,112,.55)' }}
            whileTap={disabled ? undefined : { scale: .985 }}
          >
            <span style={{ display: 'block', marginBottom: 5, fontSize: 15, fontWeight: 600, letterSpacing: '.02em' }}>{advisor.name}</span>
            <span style={{ display: '-webkit-box', overflow: 'hidden', WebkitBoxOrient: 'vertical', WebkitLineClamp: compact ? 3 : 2, color: '#aaa3b2', fontSize: 12, lineHeight: 1.5 }}>{advisor.description}</span>
            {selected ? <span aria-hidden style={{ position: 'absolute', top: 12, right: 12, display: 'grid', width: 22, height: 22, placeItems: 'center', borderRadius: '50%', color: '#17121d', background: 'linear-gradient(135deg,#f7dda2,#c89442)', boxShadow: '0 0 18px rgba(242,196,112,.35)' }}><Check size={14} strokeWidth={3} /></span> : null}
            {disabled && selected ? <span aria-hidden style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', borderRadius: 12, background: 'rgba(5,7,14,.6)' }}><LoaderCircle className="animate-spin" size={22} /></span> : null}
          </motion.button>
        )
      })}
    </div>
  )
}
