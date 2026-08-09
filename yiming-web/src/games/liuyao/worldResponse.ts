/**
 * 京房八宫世应表（按卦名）。
 * 应爻 = 世爻对宫，即 +3（1-6 环绕）。
 */
const WORLD_YAO_BY_NAME: Record<string, number> = {
  // 乾宫
  乾为天: 6,
  天风姤: 1,
  天山遁: 2,
  天地否: 3,
  风地观: 4,
  山地剥: 5,
  火地晋: 4,
  火天大有: 3,
  // 坤宫
  坤为地: 6,
  地雷复: 1,
  地泽临: 2,
  地天泰: 3,
  雷天大壮: 4,
  泽天夬: 5,
  水天需: 4,
  水地比: 3,
  // 震宫
  震为雷: 6,
  雷地豫: 1,
  雷水解: 2,
  雷风恒: 3,
  地风升: 4,
  水风井: 5,
  泽风大过: 4,
  泽雷随: 3,
  // 巽宫
  巽为风: 6,
  风天小畜: 1,
  风火家人: 2,
  风雷益: 3,
  天雷无妄: 4,
  火雷噬嗑: 5,
  山雷颐: 4,
  山风蛊: 3,
  // 坎宫
  坎为水: 6,
  水泽节: 1,
  水雷屯: 2,
  水火既济: 3,
  泽火革: 4,
  雷火丰: 5,
  地火明夷: 4,
  地水师: 3,
  // 离宫
  离为火: 6,
  火山旅: 1,
  火风鼎: 2,
  火水未济: 3,
  山水蒙: 4,
  风水涣: 5,
  天水讼: 4,
  天火同人: 3,
  // 艮宫
  艮为山: 6,
  山火贲: 1,
  山天大畜: 2,
  山泽损: 3,
  火泽睽: 4,
  天泽履: 5,
  风泽中孚: 4,
  风山渐: 3,
  // 兑宫
  兑为泽: 6,
  泽水困: 1,
  泽地萃: 2,
  泽山咸: 3,
  水山蹇: 4,
  地山谦: 5,
  雷山小过: 4,
  雷泽归妹: 3,
}

const toResponseYao = (worldYao: number): number => ((worldYao + 2) % 6) + 1

export const getWorldResponseByHexagramName = (
  hexagramName: string,
): { worldYao: number; responseYao: number } => {
  const worldYao = WORLD_YAO_BY_NAME[hexagramName]
  if (!worldYao) {
    throw new Error(`Unknown hexagram for world/response: ${hexagramName}`)
  }

  return {
    worldYao,
    responseYao: toResponseYao(worldYao),
  }
}
