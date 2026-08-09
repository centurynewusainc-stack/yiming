import type { FourPillars } from '../types'
import { tenGodBetween } from '../engine/tenGods'
import { areBanHeBranches, areHaiBranches, areXingBranches, relateBranches } from '../../shared/earthlyBranchRelations'
import type { BaziCycleFacts, BaziCycleRelationKind } from './types'

const relationKind = (left: string, right: string): BaziCycleRelationKind | undefined => {
  const primary = relateBranches(left, right)
  if (primary) return primary
  if (areHaiBranches(left, right)) return '六害'
  if (areXingBranches(left, right)) return '相刑'
  if (areBanHeBranches(left, right)) return '半合'
  return undefined
}

export const buildBaziCycleFacts = (natal: FourPillars, ganZhi: string): BaziCycleFacts => {
  if (ganZhi.length < 2) throw new Error(`Invalid cycle ganZhi: ${ganZhi}`)
  const transitStem = ganZhi.charAt(0)
  const transitBranch = ganZhi.charAt(1)
  const pillars = Object.entries(natal) as Array<['year' | 'month' | 'day' | 'hour', { stem: string; branch: string }]>
  return {
    ganZhi,
    stemTenGod: tenGodBetween(natal.day.stem, transitStem),
    relations: pillars.flatMap(([natalPillar, pillar]) => {
      const kind = relationKind(pillar.branch, transitBranch)
      return kind ? [{ natalPillar, natalBranch: pillar.branch, transitBranch, kind }] : []
    }),
  }
}
