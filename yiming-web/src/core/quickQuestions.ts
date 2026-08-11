export interface QuickQuestionConfig {
  liuyao: string[]
  qimen: string[]
  palmistry: string[]
  zhougong: string[]
}

export const quickQuestionsConfig: QuickQuestionConfig = {
  liuyao: [
    '目前这件事最值得留意的变化是什么？', '近期事业推进的阻力在哪里？', '这次合作适合继续投入吗？',
    '现在调整工作方向是否合适？', '这项投资应当先验证什么？', '我与对方的关系会如何发展？',
    '今年置业需要注意哪些条件？', '这次出行的准备是否充分？', '近期财务安排应当保守还是积极？',
    '当前决策有哪些被忽略的风险？', '学习计划怎样安排更顺势？', '家庭事务应该从哪里着手？',
  ],
  qimen: [
    '这个项目目前的最佳突破口在哪里？', '近期适合主动争取新机会吗？', '当前谈判应该先处理哪个条件？',
    '这次迁居的时机与准备是否匹配？', '合作关系中谁是关键推动者？', '下一阶段事业应当守成还是拓展？',
    '这次出行有哪些时间与方位提示？', '当前计划最可能受什么因素影响？', '求职时应该突出哪类优势？',
    '财务决策有哪些可先小步验证？', '关系沟通的合适切入点是什么？', '近期身心节律应如何调整？',
  ],
  palmistry: [
    '掌纹反映出哪些稳定的行为倾向？', '事业相关纹路有哪些可见特征？', '感情线的形态通常如何解释？',
    '掌型与做事方式有什么传统说法？', '哪些细节与压力管理有关？', '我可能更适合怎样的工作环境？',
    '关系经营上有哪些可参考的提醒？', '手掌中哪些区域需要更清晰的照片？', '长期成长更适合怎样积累？',
    '沟通与决策倾向有什么线索？', '请区分可见特征与传统解释', '有哪些结论仍需要现实验证？',
  ],
  zhougong: [
    '反复梦见水可能与什么感受有关？', '梦见被追赶通常反映哪些压力？', '梦见考试失利可以怎样理解？',
    '梦见已故亲人时应关注什么情绪？', '梦见迷路与近期选择有关吗？', '梦见飞翔可能象征什么愿望？',
    '梦见老房子与记忆有什么联系？', '梦见掉牙有哪些常见心理解释？', '梦见结婚是否一定预示现实事件？',
    '梦见捡到钱可以从哪些角度理解？', '梦见蛇时哪些情境细节最重要？', '怎样记录梦境才能得到更可靠的分析？',
  ],
}

export const getRandomQuestions = (type: keyof QuickQuestionConfig, count = 3): string[] => {
  const pool = [...quickQuestionsConfig[type]]
  const wanted = Math.max(0, Math.min(Math.floor(count), pool.length))
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]]
  }
  return pool.slice(0, wanted)
}

export const getQuestionStats = () => ({
  liuyao: quickQuestionsConfig.liuyao.length,
  qimen: quickQuestionsConfig.qimen.length,
  palmistry: quickQuestionsConfig.palmistry.length,
  total: Object.values(quickQuestionsConfig).reduce((total, questions) => total + questions.length, 0),
})
