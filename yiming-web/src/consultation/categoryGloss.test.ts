import { describe, expect, it } from 'vitest'

import { dreamCategoryGloss, palmistryCategoryGloss, tenGodRoleGloss, getUseGodRelationGloss, usefulDoorGloss } from './categoryGloss'

describe('categoryGloss', () => {
  it('disambiguates 妻财 by relationship vs wealth', () => {
    expect(getUseGodRelationGloss('妻财', 'relationship')).toContain('感情互动')
    expect(getUseGodRelationGloss('妻财', 'wealth')).toContain('财运资源')
    expect(getUseGodRelationGloss('妻财')).toMatch(/财运|感情/)
  })

  it('disambiguates 生门/休门/开门 by category', () => {
    expect(usefulDoorGloss('生门', 'wealth')).toContain('财运')
    expect(usefulDoorGloss('休门', 'family')).toContain('家庭沟通')
    expect(usefulDoorGloss('开门', 'career')).toContain('事业推进')
  })

  it('disambiguates 十神 roles by category', () => {
    expect(tenGodRoleGloss('正财', 'wealth')).toContain('财运资源与收益边界')
    expect(tenGodRoleGloss('正印', 'family')).toContain('家庭承托与支持系统')
    expect(tenGodRoleGloss('七杀', 'career')).toContain('事业岗位')
  })

  it('maps dream and palmistry topic glosses', () => {
    expect(dreamCategoryGloss('relationship')).toContain('感情互动边界')
    expect(dreamCategoryGloss('career')).toContain('事业学业')
    expect(dreamCategoryGloss('fortune')).toMatch(/节奏|加减码/)
    expect(palmistryCategoryGloss('career')).toContain('智慧线')
    expect(palmistryCategoryGloss('relationship')).toContain('感情线')
    expect(palmistryCategoryGloss('fortune')).toMatch(/加减码|承压/)
  })
})
