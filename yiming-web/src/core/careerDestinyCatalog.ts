import type { CareerAbility } from './portalDestinyExperience'

export type CareerFamily = {
  id: string
  name: string
  omen: string
  description: string
  roles: string[]
  weights: Record<CareerAbility['key'], number>
  path: Array<{ stage: string; period: string; title: string; actions: string[] }>
}

const sharedPath = (craft: string, lead: string) => [
  { stage: '入门', period: '0–2 年', title: `${craft}执行者`, actions: ['建立专业基本功', '完成可展示成果', '用真实反馈校准方向'] },
  { stage: '进阶', period: '2–5 年', title: `${craft}骨干`, actions: ['独立承担复杂任务', '形成稳定方法与作品', '开始协作和带教'] },
  { stage: '资深', period: '5–8 年', title: `资深${craft}专家`, actions: ['负责关键结果', '建立跨团队影响力', '沉淀可复用的方法'] },
  { stage: '领导', period: '8 年以上', title: lead, actions: ['决定方向与资源配置', '培养专业梯队', '对长期结果负责'] },
]

export const careerFamilies: CareerFamily[] = [
  { id: 'product', name: '产品与体验', omen: '食伤生财 · 水星与第十宫', description: '连接需求、设计、技术与商业，把模糊问题变成可交付产品。', roles: ['产品助理','产品经理','高级产品经理','产品总监','用户研究员','交互设计师','UX 设计师','服务设计师'], weights: { creative:.2, execution:.14, analysis:.16, technical:.08, communication:.24, leadership:.18 }, path: sharedPath('产品','产品负责人 / CPO') },
  { id: 'data', name: '数据与研究', omen: '印星得用 · 水星分析倾向', description: '以证据、模型和结构化研究支持判断。', roles: ['数据专员','数据分析师','商业分析师','数据科学家','算法研究员','行业研究员','用户研究员','研究负责人'], weights: { creative:.08, execution:.14, analysis:.3, technical:.25, communication:.13, leadership:.1 }, path: sharedPath('数据','数据负责人 / 首席数据官') },
  { id: 'engineering', name: '工程与技术', omen: '印比相生 · 土星结构倾向', description: '构建稳定系统，用工程方法解决复杂约束。', roles: ['前端工程师','后端工程师','移动端工程师','测试工程师','运维工程师','安全工程师','架构师','技术负责人'], weights: { creative:.1, execution:.22, analysis:.2, technical:.32, communication:.08, leadership:.08 }, path: sharedPath('工程','技术负责人 / CTO') },
  { id: 'strategy', name: '战略与咨询', omen: '官印相生 · 木星扩展倾向', description: '整理复杂局面，形成策略、路径与组织共识。', roles: ['咨询顾问','战略分析师','行业顾问','组织发展顾问','投融资顾问','政策研究员','战略经理','合伙人'], weights: { creative:.1, execution:.12, analysis:.25, technical:.08, communication:.25, leadership:.2 }, path: sharedPath('咨询','咨询合伙人 / 战略负责人') },
  { id: 'finance', name: '金融与财会', omen: '财星有序 · 二宫资源主题', description: '管理资源、风险、交易与长期价值。', roles: ['会计','审计师','税务顾问','财务分析师','风控专员','精算师','投资经理','财务负责人'], weights: { creative:.04, execution:.22, analysis:.28, technical:.2, communication:.12, leadership:.14 }, path: sharedPath('财务','财务总监 / CFO') },
  { id: 'operations', name: '运营与供应链', omen: '正官主序 · 六宫日常系统', description: '把资源、流程和人员组织成稳定交付。', roles: ['运营专员','项目经理','采购专员','供应链计划','物流经理','质量经理','运营经理','运营负责人'], weights: { creative:.06, execution:.3, analysis:.18, technical:.1, communication:.18, leadership:.18 }, path: sharedPath('运营','运营负责人 / COO') },
  { id: 'marketing', name: '市场与增长', omen: '食神表达 · 火象传播倾向', description: '理解受众、创造叙事并推动增长与交易。', roles: ['内容运营','品牌专员','市场策划','增长运营','广告投放','公关经理','市场经理','市场负责人'], weights: { creative:.24, execution:.16, analysis:.12, technical:.06, communication:.28, leadership:.14 }, path: sharedPath('市场','市场负责人 / CMO') },
  { id: 'sales', name: '销售与客户成功', omen: '偏财流通 · 七宫关系主题', description: '建立信任、识别需求并推动长期合作。', roles: ['销售顾问','商务拓展','客户成功','渠道经理','大客户经理','售前顾问','销售经理','商业负责人'], weights: { creative:.08, execution:.18, analysis:.08, technical:.04, communication:.38, leadership:.24 }, path: sharedPath('商业','销售负责人 / 商业副总裁') },
  { id: 'education', name: '教育与知识', omen: '印星主学 · 木星传承倾向', description: '学习、解释和传递知识，帮助他人成长。', roles: ['教师','课程设计师','教研员','培训师','学术编辑','教育产品经理','教研主管','教育负责人'], weights: { creative:.14, execution:.14, analysis:.2, technical:.06, communication:.3, leadership:.16 }, path: sharedPath('教研','教研负责人 / 院长') },
  { id: 'health', name: '健康与照护', omen: '印星护持 · 六宫身心主题', description: '以专业规范、耐心和责任支持生命健康。', roles: ['护理人员','康复治疗师','营养师','心理咨询师','药师','公共卫生专员','科室负责人','健康管理负责人'], weights: { creative:.04, execution:.24, analysis:.2, technical:.16, communication:.24, leadership:.12 }, path: sharedPath('健康服务','专业负责人 / 机构负责人') },
  { id: 'legal', name: '法律与合规', omen: '官星明晰 · 土星边界倾向', description: '维护规则、边界和可持续秩序。', roles: ['法务助理','律师','合规专员','知识产权顾问','风控经理','法务经理','合规总监','总法律顾问'], weights: { creative:.04, execution:.2, analysis:.3, technical:.12, communication:.2, leadership:.14 }, path: sharedPath('法律','法务负责人 / 总法律顾问') },
  { id: 'creative', name: '内容与创意', omen: '食伤吐秀 · 金星审美倾向', description: '以文字、视觉、声音和叙事创造文化价值。', roles: ['编辑','文案','记者','插画师','摄影师','导演','艺术指导','创意负责人'], weights: { creative:.4, execution:.1, analysis:.1, technical:.08, communication:.22, leadership:.1 }, path: sharedPath('创意','创意总监 / 内容负责人') },
  { id: 'people', name: '人力与组织', omen: '官印协同 · 七宫合作主题', description: '识别人、搭建制度并支持组织协作。', roles: ['招聘专员','HRBP','薪酬绩效','学习发展','组织发展','人力经理','人力总监','首席人力官'], weights: { creative:.08, execution:.2, analysis:.14, technical:.04, communication:.3, leadership:.24 }, path: sharedPath('组织','人力负责人 / CHRO') },
  { id: 'service', name: '服务与生活方式', omen: '财星流通 · 金星体验倾向', description: '通过细致体验、现场协作和稳定服务创造价值。', roles: ['客户服务','酒店运营','餐饮管理','活动策划','旅游顾问','零售店长','区域经理','服务品牌负责人'], weights: { creative:.12, execution:.24, analysis:.06, technical:.03, communication:.34, leadership:.21 }, path: sharedPath('服务','区域负责人 / 品牌负责人') },
  { id: 'environment', name: '环境与实体产业', omen: '土木相济 · 四宫根基主题', description: '面向自然、制造、建筑与长期实体系统。', roles: ['农业技术员','环境工程师','建筑设计师','工业工程师','制造工程师','能源分析师','项目总工','产业负责人'], weights: { creative:.1, execution:.24, analysis:.2, technical:.26, communication:.08, leadership:.12 }, path: sharedPath('产业','总工程师 / 产业负责人') },
]

export const matchCareerFamilies = (abilities: CareerAbility[]) => {
  const values = Object.fromEntries(abilities.map((item) => [item.key, item.score])) as Record<CareerAbility['key'], number>
  return careerFamilies.map((family) => {
    const score = Math.round(Object.entries(family.weights).reduce((sum, [key, weight]) => sum + (values[key as CareerAbility['key']] || 60) * weight, 0))
    return { ...family, score: Math.max(45, Math.min(95, score)), level: score >= 80 ? '重点探索' : score >= 70 ? '值得验证' : '保留可能' }
  }).sort((a, b) => b.score - a.score)
}
