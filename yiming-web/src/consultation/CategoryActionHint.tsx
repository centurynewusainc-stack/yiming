import { buildCategoryFollowUpActionHint } from './categoryActionPlan'
import type { ConsultationCategory } from './types'

type CategoryActionHintProps = {
  category: ConsultationCategory
  className?: string
}

/** 议题即时动作 + 避坑提示（入口/报告/追问/记录同源） */
export const CategoryActionHint = ({
  category,
  className = 'mt-3 text-sm leading-7 text-[#AAAAAA]',
}: CategoryActionHintProps) => (
  <p className={className}>{buildCategoryFollowUpActionHint(category)}</p>
)
