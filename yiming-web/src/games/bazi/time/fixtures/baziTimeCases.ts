import type { BaziCivilInput, BaziGender } from '../../engine/types'

export type BaziTimeFixture = {
  id: string
  input: BaziCivilInput
  gender: BaziGender
  expectedForward: boolean
  purpose: string
}

/**
 * Z1 验证输入。这里只冻结独立可复核的政策预期，不在研发期运行或反向抄录引擎输出。
 * 起运时间与完整大运年表须在 Z1 由第二来源交叉核对后锁定快照。
 */
export const BAZI_TIME_FIXTURES: BaziTimeFixture[] = [
  {
    id: 'yang-year-male-forward',
    input: { year: 1990, month: 5, day: 15, hour: 14, minute: 30 },
    gender: '男',
    expectedForward: true,
    purpose: '阳年男命顺排；覆盖普通起运与十步大运',
  },
  {
    id: 'yang-year-female-reverse',
    input: { year: 1990, month: 5, day: 15, hour: 14, minute: 30 },
    gender: '女',
    expectedForward: false,
    purpose: '同一出生时刻仅改变性别，验证逆排与交运差异',
  },
  {
    id: 'yin-year-male-reverse',
    input: { year: 2000, month: 1, day: 1, hour: 12, minute: 0 },
    gender: '男',
    expectedForward: false,
    purpose: '阴年男命逆排；覆盖跨世纪流年序列',
  },
  {
    id: 'lichun-policy-boundary',
    input: { year: 2024, month: 2, day: 4, hour: 17, minute: 0 },
    gender: '女',
    expectedForward: true,
    purpose: '立春后甲辰年女命顺排；与四柱黄金用例共用边界',
  },
]
