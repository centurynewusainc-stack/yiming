import { Check } from 'lucide-react'
import { dawnGradient } from '../styles/designTokens'

export type ConsultationStep = 'intake' | 'method' | 'report' | 'chat'

const STEPS: Array<{ key: ConsultationStep; label: string }> = [
  { key: 'intake', label: '问事' },
  { key: 'method', label: '择法' },
  { key: 'report', label: '报告' },
  { key: 'chat', label: '追问' },
]

interface ConsultationStepperProps {
  current: ConsultationStep
}

/**
 * 「拾级步进」：问事→择法→报告→追问，逐级抬升、逐级点亮
 * 当前步 = 曦金点亮（行动）；已过步 = 夜澜打勾（已沉淀的盘面）
 */
const ConsultationStepper = ({ current }: ConsultationStepperProps) => {
  const currentIndex = STEPS.findIndex((step) => step.key === current)

  return (
    <ol aria-label="咨询流程" className="flex items-start gap-2 md:gap-3">
      {STEPS.map((step, index) => {
        const isDone = index < currentIndex
        const isCurrent = index === currentIndex

        return (
          <li
            key={step.key}
            aria-current={isCurrent ? 'step' : undefined}
            className="flex flex-1 flex-col items-center gap-1.5"
            style={{ marginTop: `${(STEPS.length - 1 - index) * 5}px` }}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition-colors ${
                isCurrent
                  ? 'text-black shadow-[0_0_16px_rgba(255,153,0,0.45)]'
                  : isDone
                    ? 'border border-lan-500/60 bg-lan-900/50 text-lan-100'
                    : 'border border-void-750 bg-void-900 text-[#777777]'
              }`}
              style={isCurrent ? { background: dawnGradient } : undefined}
            >
              {isDone ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span
              className={`text-[11px] font-semibold md:text-xs ${
                isCurrent ? 'text-xi-400' : isDone ? 'text-lan-100' : 'text-[#777777]'
              }`}
            >
              {step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export default ConsultationStepper
