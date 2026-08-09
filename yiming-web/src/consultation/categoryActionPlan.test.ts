import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  buildCategoryActionHint,
  buildCategoryFollowUpActionHint,
  categoryAvoid,
  categoryHiddenFactors,
  categoryRiskWarnings,
  categoryShortTerm,
  categoryTimeline,
  posterHookForCategory,
} from './categoryActionPlan'
import { categoryLabel } from './reportTemplate'
import type { ConsultationCategory } from './types'

describe('categoryActionPlan', () => {
  it('customizes shortTerm and avoid by category', () => {
    expect(categoryShortTerm('wealth')[0]).toMatch(/观察窗口|加仓/)
    expect(categoryAvoid('wealth')[0]).toMatch(/重仓|波动/)
    expect(categoryAvoid('dream')[0]).toMatch(/预言/)
  })

  it('builds prompt action hint and category poster hooks', () => {
    expect(buildCategoryActionHint('family')).toContain('家庭事务')
    expect(buildCategoryActionHint('family')).toContain('责任分工')
    expect(posterHookForCategory('wealth')).toBe('先定止损与观察窗')
    expect(posterHookForCategory('fortune')).toBe('先稳住阶段节奏，再谈加减码')
  })

  it('customizes risk warnings, timeline and hidden factors by category', () => {
    expect(categoryRiskWarnings('dream').join('')).toMatch(/预言/)
    expect(categoryRiskWarnings('career').join('')).toMatch(/辞职|签约/)
    expect(categoryTimeline('family').sevenDays).toMatch(/一件具体事项/)
    expect(categoryTimeline('career').thirtyDays).toMatch(/关键条件/)
    expect(categoryHiddenFactors('wealth')[0]).toMatch(/手续费|流动性/)
    expect(categoryHiddenFactors('relationship')[0]).toMatch(/态度|边界/)
    expect(buildCategoryFollowUpActionHint('wealth')).toMatch(/议题行动/)
    expect(buildCategoryFollowUpActionHint('wealth')).toMatch(/止损|观察窗口|重仓/)
  })

  it('customizes fortune action plan beyond generic defaults', () => {
    expect(categoryShortTerm('fortune')[0]).toMatch(/节奏|加减码/)
    expect(categoryAvoid('fortune')[0]).toMatch(/加减码|节奏/)
    expect(categoryRiskWarnings('fortune').join('')).toMatch(/加减码|节奏/)
    expect(categoryTimeline('fortune').sevenDays).toMatch(/节奏|指标/)
    expect(categoryHiddenFactors('fortune')[0]).toMatch(/节奏|指标/)
    expect(buildCategoryFollowUpActionHint('fortune')).toMatch(/议题行动/)
    expect(buildCategoryFollowUpActionHint('fortune')).toMatch(/节奏|加减码/)
  })

  it('keeps public share shell category fallback hints in sync', () => {
    const shell = readFileSync(
      path.resolve(process.cwd(), 'backend/modules/shareSnapshots.js'),
      'utf8',
    )
    const categories: ConsultationCategory[] = [
      'relationship',
      'career',
      'wealth',
      'family',
      'dream',
      'fortune',
    ]
    for (const category of categories) {
      expect(shell).toContain(categoryLabel(category))
      expect(shell).toContain(buildCategoryFollowUpActionHint(category))
    }
  })
})
