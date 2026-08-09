import { readingBoundaryByMethod } from './methodReadingBoundaryCopy'
import type { ConsultationMethod } from './types'

type MethodReadingBoundaryProps = {
  method: ConsultationMethod
  className?: string
}

export const MethodReadingBoundary = ({
  method,
  className = 'rounded-xl border border-black/10 bg-[#fffdf8] p-5 text-sm leading-7 text-[#5B5960]',
}: MethodReadingBoundaryProps) => {
  const boundary = readingBoundaryByMethod[method]
  if (!boundary) return null

  return (
    <section role="status" className={className}>
      <p className="font-bold text-[#8a4a2a]">{boundary.title}</p>
      <p className="mt-2">{boundary.body}</p>
    </section>
  )
}
