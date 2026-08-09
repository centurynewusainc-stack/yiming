import { describe, expect, it } from 'vitest'

import { getWorldResponseByHexagramName } from './worldResponse'

describe('liuyao worldResponse', () => {
  it('uses Jing Fang palace seats for pure and first-generation hexagrams', () => {
    expect(getWorldResponseByHexagramName('乾为天')).toEqual({ worldYao: 6, responseYao: 3 })
    expect(getWorldResponseByHexagramName('天风姤')).toEqual({ worldYao: 1, responseYao: 4 })
    expect(getWorldResponseByHexagramName('坤为地')).toEqual({ worldYao: 6, responseYao: 3 })
    expect(getWorldResponseByHexagramName('地雷复')).toEqual({ worldYao: 1, responseYao: 4 })
  })

  it('keeps you-hun and gui-hun seats', () => {
    expect(getWorldResponseByHexagramName('火地晋')).toEqual({ worldYao: 4, responseYao: 1 })
    expect(getWorldResponseByHexagramName('火天大有')).toEqual({ worldYao: 3, responseYao: 6 })
  })
})
