import { readSubstantialChartString } from '../shared/chartString'

export const DREAM_CATEGORIES = Object.freeze({
  EMOTIONS: 'emotions', CAREER: 'career', WEALTH: 'wealth', HEALTH: 'health',
  FAMILY: 'family', TRAVEL: 'travel', NATURE: 'nature', ANIMALS: 'animals',
  OBJECTS: 'objects', PEOPLE: 'people', SPIRITS: 'spirits', OTHER: 'other',
})

export interface DreamCategoryInfo {
  id: string
  name: string
  description: string
  keywords: string[]
  color: string
}

type CategoryDefinition = [id: string, name: string, description: string, color: string, keywords: string[]]
const categoryDefinitions: CategoryDefinition[] = [
  ['emotions', '感情姻缘', '恋爱、婚姻、情感相关的梦境', '#FF69B4', ['结婚', '恋爱', '分手', '吵架', '亲吻', '拥抱', '暗恋', '表白', '婚礼', '离婚']],
  ['career', '事业学业', '工作、学习、考试相关的梦境', '#4169E1', ['工作', '考试', '升职', '失业', '面试', '老板', '同事', '学校', '考试', '毕业']],
  ['wealth', '财运金钱', '金钱、财富、投资相关的梦境', '#FFD700', ['钱', '发财', '中奖', '捡钱', '丢钱', '投资', '股票', '银行', '金银', '宝石']],
  ['health', '健康生死', '身体健康、疾病、生死相关的梦境', '#32CD32', ['生病', '死亡', '医院', '药', '手术', '受伤', '血', '医生', '康复', '治疗']],
  ['family', '家庭亲情', '家人、亲戚、家庭关系的梦境', '#FF6347', ['父母', '孩子', '兄弟', '姐妹', '祖父母', '亲戚', '家庭', '团聚', '争吵', '和睦']],
  ['travel', '出行旅游', '旅行、交通、地点相关的梦境', '#20B2AA', ['旅行', '飞行', '开车', '坐车', '迷路', '回家', '搬家', '山', '海', '桥']],
  ['nature', '自然天象', '天气、自然现象、宇宙相关的梦境', '#9370DB', ['下雨', '晴天', '雪', '地震', '洪水', '火', '风', '彩虹', '太阳', '月亮']],
  ['animals', '动物昆虫', '各种动物、昆虫相关的梦境', '#CD853F', ['狗', '猫', '蛇', '鸟', '鱼', '老虎', '龙', '马', '虫子', '蝴蝶']],
  ['objects', '物品器具', '日常物品、工具、器具的梦境', '#708090', ['手机', '车', '衣服', '鞋子', '书', '食物', '房子', '钥匙', '包', '眼镜']],
  ['people', '人物角色', '梦见各种人物、角色的梦境', '#DDA0DD', ['明星', '朋友', '陌生人', '老人', '小孩', '美女', '帅哥', '死人', '仇人', '恩人']],
  ['spirits', '神灵鬼怪', '神仙、鬼怪、灵异现象的梦境', '#B22222', ['鬼', '神仙', '佛', '观音', '土地', '祖先', '灵魂', '法师', '寺庙', '庙会']],
  ['other', '其他类型', '无法归类的特殊梦境', '#696969', ['奇异', '超现实', '变形', '时空', '预言', '重复', '噩梦', '美梦', '模糊', '清晰']],
]

export const dreamCategories: DreamCategoryInfo[] = categoryDefinitions.map(([id, name, description, color, keywords]) => ({ id, name, description, color, keywords }))

export interface DreamAnalysisResult {
  dreamDescription: string
  keywords: string[]
  categories: DreamCategoryInfo[]
  symbolism: string[]
  fortune: 'great' | 'good' | 'neutral' | 'bad' | 'terrible' | ''
  timestamp: number
}

const symbolismByCategory: Record<string, [string, string]> = {
  emotions: ['感情运势的变化', '内心情感的体现'],
  career: ['事业发展的征兆', '工作状态的反映'],
  wealth: ['财运的起伏', '物质欲望的表达'],
  health: ['身体状况的预警', '生命力的象征'],
  family: ['家庭关系的映射', '血缘情深的体现'],
  travel: ['人生道路的指引', '前进方向的暗示'],
  nature: ['环境压力的投射', '节奏变化的提醒'],
  animals: ['本能欲望的体现', '情绪冲动的象征'],
  objects: ['日常生活的反映', '物质世界的投射'],
  people: ['人际关系的暗示', '社交状态的体现'],
  spirits: ['未被正视的内心压力', '旧问题反复回返的提醒'],
  other: ['潜意识的神秘表达', '内心深层的映射'],
}

const favorableWords = ['发财', '结婚', '升职', '中奖', '康复', '团聚', '成功', '喜悦', '美好', '光明']
const stressfulWords = ['死亡', '疾病', '失业', '分手', '争吵', '灾难', '痛苦', '黑暗', '恐惧', '失败']

const scoreFortune = (text: string): Exclude<DreamAnalysisResult['fortune'], ''> => {
  const score = favorableWords.filter((word) => text.includes(word)).length - stressfulWords.filter((word) => text.includes(word)).length
  if (score >= 3) return 'great'
  if (score >= 1) return 'good'
  if (score <= -3) return 'terrible'
  if (score <= -1) return 'bad'
  return 'neutral'
}

export function analyzeDream(dreamText: string): DreamAnalysisResult {
  const dreamDescription = readSubstantialChartString(dreamText)
  if (!dreamDescription) return { dreamDescription: '', keywords: [], categories: [], symbolism: [], fortune: '', timestamp: Date.now() }

  const normalized = dreamDescription.toLowerCase()
  const matches = dreamCategories.map((category) => ({
    category,
    keywords: category.keywords.filter((keyword) => normalized.includes(keyword)),
  })).filter(({ keywords }) => keywords.length > 0)
  const categories = matches.length > 0 ? matches.map(({ category }) => category) : dreamCategories.filter(({ id }) => id === DREAM_CATEGORIES.OTHER)
  const symbolism = [...new Set(categories.flatMap(({ id }) => symbolismByCategory[id] ?? symbolismByCategory.other))]

  return {
    dreamDescription,
    keywords: matches.flatMap(({ keywords }) => keywords),
    categories,
    symbolism,
    fortune: scoreFortune(normalized),
    timestamp: Date.now(),
  }
}

const fortunePresentation = {
  great: { text: '情绪偏积极', color: '#FF6B35', emoji: '🎉' },
  good: { text: '情绪偏稳', color: '#4ECDC4', emoji: '✨' },
  bad: { text: '情绪偏紧绷', color: '#FFA500', emoji: '⚠️' },
  terrible: { text: '压力感偏高', color: '#FF4500', emoji: '🌧️' },
  neutral: { text: '情绪中性', color: '#808080', emoji: '☁️' },
} as const

export const getFortuneDescription = (fortune: string) => fortunePresentation[fortune as keyof typeof fortunePresentation] ?? fortunePresentation.neutral
export const getCategoryColor = (categoryId: string) => dreamCategories.find(({ id }) => id === categoryId)?.color ?? '#696969'

const reflectionAdvice = [
  '梦境更像潜意识提醒，先抓住1-3个核心意象再映射现实', '把醒后情绪当成信号：紧绷就先减消耗，再决定深挖',
  '重复出现的场景通常对应还没收尾的现实事项', '解梦是象征映射，不是必然应验的预言',
  '梦见旧人旧事时，先问自己现在被什么牵住', '清晰的梦境值得记录，但行动仍要以白天证据为准',
  '梦与现实相反时，更适合复盘压力来源，而不是恐慌', '定期记录梦境有助于看见自己的压力与愿望主线',
]

export function getRandomDreamAdvice(): string[] {
  const pool = [...reflectionAdvice]
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]]
  }
  return pool.slice(0, 3)
}

export const isValidDreamDescription = (text: string) => typeof text === 'string' && text.trim().length >= 5 && /[\u4e00-\u9fa5a-z]/iu.test(text)
export type ZhouGongResult = DreamAnalysisResult
