import { categoryLabel, methodLabel } from './reportTemplate'
import { preferredStylePromptHint } from './preferredStyle'
import { readingBoundaryPromptHint } from './methodReadingBoundaryCopy'
import { buildCategoryActionHint, categoryHiddenFactors } from './categoryActionPlan'
import {
  dreamCategoryGloss,
  palmistryCategoryGloss,
  tenGodRoleGloss,
  getUseGodRelationGloss,
  usefulDoorGloss,
} from './categoryGloss'
import { buildBaziKnowledgePromptContext } from '../knowledge/baziPromptContext'
import { buildLiuyaoKnowledgePromptContext } from '../knowledge/liuyaoPromptContext'
import { buildPalmistryKnowledgePromptContext } from '../knowledge/palmistryPromptContext'
import { buildQimenKnowledgePromptContext } from '../knowledge/qimenPromptContext'
import { buildZhougongKnowledgePromptContext } from '../knowledge/zhougongPromptContext'
import { hasBaziSkippedReason } from '../games/bazi/chartAnchor'
import { hasValidConsultationChartSignal } from './chartSignalGate'
import { readSubstantialChartString } from '../games/shared/chartString'
import { buildBaziUnsetGuardianBuddhaHint, omitBlankBaziDecorFields } from '../games/bazi/guardianBuddhaHint'
import type { ConsultationCategory, ConsultationIntake, ConsultationMethod } from './types'
import { buildRetrievalPromptContext, type KnowledgeRetrievalTrace } from '../knowledge/retrieval/client'

const METHOD_PROMPT_INSTRUCTIONS: Partial<Record<ConsultationMethod, string>> = {
  liuyao: `
11. 这是六爻咨询，必须明确输出：本卦、变卦、动爻、世应、用神、应期线索。
12. 每条建议必须对应一条具体依据，并明确对应到相关卦象、动爻、世应、用神或应期线索。
13. 请在现有 JSON 结构中表达这些六爻信息：可将核心六爻信号写入 coreSignals，将术语解释写入 explanation，将应期线索写入 timeline 与 actionPlan，不要新增字段。
14. 若无法完全判断用神或应期，也必须说明当前最关键的六爻信号是什么。
15. 说明六爻依据时，必须交代为什么重点看这个信号。
16. 说明时间判断时，必须交代为什么先看这个时间窗口；若有 yingQi.primaryWindow，timeline 重点应对齐该窗口。
17. 若占验数据含 worldYao/responseYao/sixRelations/sixSpirits/useGod/movingRelations/changedRelations/yingQi，必须以程序结果为准；yingQi 仅为观察窗口线索（yingqi-hint-v1），不得写成精确应期日期或每日运势。
18. 六神只作气氛辅助，不得压过用神与世应；禁止因白虎/玄武等神煞词写成恐吓式断语。
19. 若有 sixRelations，解释世应时须点名对应爻位六亲；不得脱离程序六亲空谈角色。
20. 若程序检出世应地支六冲/六合/六害/相刑，须点出互动节奏：六冲、六害或相刑先降压对齐再试探，六合先小范围确认再加码；不得写成必然吉凶；不得臆造六冲/六合/六害/相刑。
21. 若程序检出用神/世/应爻支落入日旬空亡，须点出试探力偏虚：先验证再加压；不得写成必然无效、必然失败或绝对凶；不得臆造空亡。
22. 若程序检出用神/世/应逢月建六冲（月破），须点出关键爻易受月令冲击：先稳住再加压；不得写成必然失败或绝对凶；不得臆造月破。
23. 若程序检出用神/世/应逢日辰六冲（日破），须点出关键爻当日易受冲击：先稳住再加压；不得写成必然失败或绝对凶；不得臆造日破。
24. 若程序检出动爻按进神/退神简表化进或化退，须点出趋势节奏：化进可小步加压验证，化退先稳住再加压；不得写成必然成败；不得臆造化进/化退。
25. 若程序检出用神/世/应逢日辰六害（日害），须点出暗耗牵制：先降压对齐再试探；不得写成必然失败或绝对凶；不得臆造日害。
26. 若程序检出用神/世/应逢月建六害（月害），须点出暗耗牵制：先降压对齐再试探；不得写成必然失败或绝对凶；不得臆造月害。
27. 若程序检出用神/世/应逢日辰相刑（日刑），须点出别扭耗力：先降压对齐再试探；不得写成必然失败或绝对凶；不得臆造日刑。
28. 若程序检出用神/世/应逢月建相刑（月刑），须点出别扭耗力：先降压对齐再试探；不得写成必然失败或绝对凶；不得臆造月刑。
29. 若程序检出用神/世/应逢日辰半合，须点出半合呼应：先小范围确认再加码；不得写成必然顺利或绝对吉；不得臆造日半合。
30. 若程序检出用神/世/应逢月建半合，须点出半合呼应：先小范围确认再加码；不得写成必然顺利或绝对吉；不得臆造月半合。
31. 若程序检出用神/世/应与日建、月建恰成三合局，须点出成局呼应：先小范围确认再加码；不得写成必然顺利或绝对吉；不得臆造三合。
32. 用神类别映射以程序为准：家庭→父母、财运/感情→妻财、事业/综合运势→官鬼；不得凭印象改映射。
33. 同六亲消歧：妻财在感情侧重互动边界，在财运侧重资源收益；父母在家庭侧重责任承托，在梦境侧重未尽事项提醒；官鬼在事业侧重岗位规则，在综合侧重外部压力节奏。
34. 引用项目知识主题时，必须在 coreSignals 中标记“知识依据：<中文主题名>”（与知识主题标题一致，禁止写主题 ID/slug）。`,
  bazi: `
11. 这是八字咨询，必须说明当前命理重心，并明确点出当前最值得优先关注的命理信号。
12. 解释判断时，必须说明为什么重点看这些命理信号，不能只报术语结论。
13. 输出八字术语时，必须把命理术语翻成普通用户能读懂的语言，让用户知道这些信号在现实中代表什么。
14. 若占验数据 JSON 中包含 pillars、dayMaster、tenGods、twelveStages、dayMasterStrength、hiddenStems、dayMasterRoots、naYin、meta，必须以其为事实来源；不得改算四柱、十神、十二长生、藏干或纳音。
15. dayMasterStrength 仅为 heuristic-v1 启发式标签，解释时可引用其 evidence，但必须标明这是程序启发式而非绝对定论；日主与强弱可合并为“日主：甲（偏弱）”。
16. 若 tenGods.byPillar.month 存在，须优先点名月柱十神（如“十神：月劫财”），再展开其他十神或阶段信号。
17. 类别回扣：事业→官杀与食伤输出，财运→财星与资源节奏，感情→财星/食伤与互动边界，家庭→印星与责任承托；不得脱题堆砌十神词典。
18. 同十神消歧：财星在感情侧重互动付出边界，在财运侧重资源收益；官杀在事业侧重岗位规则，在综合侧重外部压力节奏；印星在家庭侧重承托支持。
19. 若程序检出日支与月支六冲/六合/六害/相刑/半合，须点出阶段节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造日月六冲/六合/六害/相刑/半合。
20. 若程序检出日支与时支六冲/六合/六害/相刑/半合，须点出当日节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造日时六冲/六合/六害/相刑/半合。
21. 若程序检出日支与年支六冲/六合/六害/相刑/半合，须点出长线节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造年日六冲/六合/六害/相刑/半合。
22. 若程序检出月支与时支六冲/六合/六害/相刑/半合，须点出落地节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造月时六冲/六合/六害/相刑/半合。
23. 若程序检出年支与月支六冲/六合/六害/相刑/半合，须点出背景与阶段节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造年月六冲/六合/六害/相刑/半合。
24. 若程序检出年支与时支六冲/六合/六害/相刑/半合，须点出背景与落地节奏：六冲、六害或相刑先降压对齐再小步调整，六合或半合先小范围确认再加码；不得写成必然吉凶或每日运势；不得臆造年时六冲/六合/六害/相刑/半合。
25. 若程序检出月/时/年支落入日旬空亡，须点出试探力偏虚：先验证再加压；不得写成必然无效、必然失败或每日运势；不得臆造空亡。
26. 若 guardianBuddha 缺失、为空或仅为占位符，禁止编造本命佛名号或相关宗教断语；占位「—」不算已检出。
27. 引用项目知识主题时，必须在 coreSignals 中标记“知识依据：<中文主题名>”（与知识主题标题一致，禁止写主题 ID/slug）。
28. 若占验数据含 currentTime / timeCycles，当前大运、流年、起运时间、顺逆排与政策版本均为程序确定性事实；必须以 currentTime 为当前阶段依据，不得改排、臆造不存在的年份或把流月扩写成每日运势。`,
  qimen: `
11. 这是奇门咨询，必须说明当前局势重心，并明确点出当前最值得优先关注的门象、星象或落宫信号。
12. 解释判断时，必须解释为什么重点看这些门象、星象或落宫信号，不能只报术数结论。
13. 输出奇门术语时，必须把术数术语翻成用户能读懂的策略语言，让用户知道这些信号在现实行动中代表什么。
14. 若占验数据含 year/month/day/hour 与 meta.pillarEngine，必须以该四柱为准，不得改算干支。
15. 若占验数据含 palaces / zhiFuPalace / zhiShiPalace / usefulGod / dutyDoor / dutyChief / escapeType / bureauNumber / meta.palaceEngine，必须以程序飞宫与用神宫结果为准，不得改排九宫或改算局数。
16. 若某宫天地盘干相同（非中宫），须点出伏吟象：节奏易原地打转，先换入口再加压；不得写成必然失败或绝对凶。
17. 若某宫地盘干飞到对冲宫天盘（非中宫），须点出反吟象：节奏易对冲拉扯，先降压换入口再试探；不得写成必然失败或绝对凶；不得臆造反吟。
18. 若程序检出门克宫（门迫），须点出入口受阻感：先放缓加压、换更顺试探口；不得写成必然失败或绝对凶；不得臆造门迫。
19. 若程序检出星克宫（星迫），须点出策略锚点受阻感：先降压换策略口再小范围试探；不得写成必然失败或绝对凶；不得臆造星迫。
20. 若程序检出时支落入日旬空亡，须点出试探力偏虚：先验证再加压；不得写成必然无效、必然失败或绝对凶；不得臆造空亡。
21. 若程序检出天盘干临击刑宫，须点出节奏卡顿感：先降压换入口再小范围试探；不得写成必然失败或绝对凶；不得臆造击刑。
22. 若程序检出天盘干临入墓宫，须点出力量收束感：先稳住再小范围试探；不得写成必然困死或绝对凶；不得臆造入墓。
23. usefulGod 为启发式；类别门象映射以程序为准：事业/综合→开门、财运→生门、家庭/感情→休门，不得凭印象改映射。
24. 同门象消歧：休门在家庭侧重沟通缓和，在感情侧重相处节奏；开门在事业侧重推进入口，在综合侧重开局入口。
25. 引用项目知识主题时，必须在 coreSignals 中标记“知识依据：<中文主题名>”（与知识主题标题一致，禁止写主题 ID/slug）。`,
  palmistry: `
11. 这是手相咨询，必须明确指出核心掌纹特征，并点出本次判断最关键的主线、杂纹或线形变化。
12. 解释判断时，必须解释这些特征为什么重要，说明它们分别对应当前状态、节奏压力或情绪消耗的哪一部分。
13. 输出手相术语时，必须翻译成普通用户能读懂的语言，让用户知道这些掌纹信号在现实里通常代表什么。
14. 若占验数据含 lineSummary / lifeLine / headLine / heartLine，必须以程序主线字段为准；这是启发式节奏提醒，不是图像识别或医疗诊断，禁止给出疾病断言。
15. 类别映射回扣：事业→智慧线与分心项，感情→感情线与情绪边界，家庭→承压与责任节奏，综合→生命线恢复力；不得脱题堆砌相学术语。
16. 同议题消歧：事业优先看判断是否被打断，感情优先看情绪是否越界，家庭优先看承压是否被责任拖垮，财运/综合先看恢复力再谈加压。
17. 报告结尾必须给出现实提醒，说明用户当下最值得优先留意的节奏、边界或行动方向。
18. 引用项目知识主题时，必须在 coreSignals 中标记“知识依据：<中文主题名>”（与知识主题标题一致，禁止写主题 ID/slug）。`,
  zhougong: `
11. 这是周公解梦咨询，必须明确指出核心梦境意象，并说明这些意象为什么是本次判断的重点。
12. 必须给出传统解释重心，说明经典解梦语境下通常如何理解这些梦境信号，不能只写笼统吉凶。
13. 解释梦境时，必须把传统象意翻译成现代白话，让用户知道这些梦境信号映射到现实里通常意味着什么。
14. 若占验数据含 fortune，须把它解释为醒后情绪底色（积极/平稳/中性/紧绷/压力偏高），不得写成必然吉凶预言；禁止恐吓式断语。
15. 类别映射回扣：感情→关系边界/互动试探，事业→节奏与投入，家庭→沟通与责任分工，综合→醒后状态管理；不得脱题堆砌梦书条目。
16. 同议题消歧：感情侧重互动边界，事业侧重投入节奏，家庭侧重责任分工，梦境/综合侧重醒后可执行动作；不得把同一意象写成万能吉凶。
17. 报告结尾必须给出现实提醒，说明用户当下在关系、情绪、压力或行动上最值得留意的一点。
18. 引用项目知识主题时，必须在 coreSignals 中标记“知识依据：<中文主题名>”（与知识主题标题一致，禁止写主题 ID/slug）。`,
}

export const buildCategoryFocusHint = (
  method: ConsultationMethod,
  category: ConsultationCategory,
  divinationData?: unknown,
): string => {
  const topic = categoryLabel(category)
  if (divinationData !== undefined) {
    if (method === 'bazi' && hasBaziSkippedReason(divinationData)) {
      return `议题类别：${topic}。八字盘尚未生成时，勿编造十神消歧，先补全出生信息。`
    }
    if (!hasValidConsultationChartSignal(method, divinationData)) {
      if (method === 'zhougong') {
        return `议题类别：${topic}。梦象信号尚不充分时，勿编造意象消歧，只按议题给可执行提醒。`
      }
      if (method === 'palmistry') {
        return `议题类别：${topic}。主线信号尚不充分时，勿编造掌纹消歧，只按议题给可执行边界提醒。`
      }
      if (method === 'liuyao') {
        return `议题类别：${topic}。盘面信号尚不充分时，勿编造用神消歧，只按议题给可执行提醒。`
      }
      if (method === 'qimen') {
        return `议题类别：${topic}。盘面信号尚不充分时，勿编造门象消歧，只按议题给可执行提醒。`
      }
      if (method === 'bazi') {
        return `议题类别：${topic}。盘面信号尚不充分时，勿编造十神消歧，只按议题给可执行提醒。`
      }
      return `议题类别：${topic}。盘面信号尚不充分时，勿编造方法消歧，只按议题给可执行提醒。`
    }
  }
  if (method === 'liuyao') {
    const relation =
      category === 'family' || category === 'dream'
        ? '父母'
        : category === 'wealth' || category === 'relationship'
          ? '妻财'
          : category === 'career' || category === 'fortune'
            ? '官鬼'
            : null
    const gloss = relation ? getUseGodRelationGloss(relation, category) : '对应当前问题最相关的一处力量'
    return `议题类别：${topic}。用神消歧提示：${relation ? `${relation}（${gloss}）` : gloss}。`
  }
  if (method === 'qimen') {
    const door =
      category === 'wealth'
        ? '生门'
        : category === 'family' || category === 'relationship'
          ? '休门'
          : category === 'career' || category === 'fortune'
            ? '开门'
            : undefined
    return `议题类别：${topic}。门象消歧提示：${usefulDoorGloss(door, category)}。`
  }
  if (method === 'bazi') {
    const sample =
      category === 'wealth' || category === 'relationship'
        ? '正财'
        : category === 'family'
          ? '正印'
          : category === 'career' || category === 'fortune'
            ? '正官'
            : '比肩'
    return `议题类别：${topic}。十神消歧提示：${tenGodRoleGloss(sample, category)}。`
  }
  if (method === 'zhougong') {
    return `议题类别：${topic}。解梦消歧提示：${dreamCategoryGloss(category)}。`
  }
  if (method === 'palmistry') {
    return `议题类别：${topic}。手相消歧提示：${palmistryCategoryGloss(category)}。`
  }
  return `议题类别：${topic}。`
}

const buildMethodSpecificInstructions = (
  method: ConsultationMethod,
  divinationData: unknown,
): string => {
  if (method === 'bazi' && hasBaziSkippedReason(divinationData)) {
    return `
11. 这是八字咨询，但当前占验数据表明出生信息不足，八字盘尚未生成。禁止编造四柱、十神、强弱或用神方向。
12. 应诚实说明请先补全性别与公历出生日期，再围绕问题给出可执行的阶段观察提醒。
13. 不得在 coreSignals 中写入虚构命理信号或知识依据；禁止用成功率/吉利程度百分比冒充定论。
14. 类别映射仅在有实质盘面时回扣；无盘时按议题给可执行提醒。`
  }
  if (!hasValidConsultationChartSignal(method, divinationData)) {
    if (method === 'palmistry') {
      return `
11. 这是手相咨询，但当前占验数据无实质主线字段（可能未上传掌图）。禁止编造掌纹识别结果或假主线特征。
12. 应诚实说明主线未检出，围绕问题语境给出可执行的节奏/边界提醒，而不是医疗诊断或命定宣判。
13. 报告结尾仍须给出现实提醒；不得在 coreSignals 中写入虚构掌纹信号或知识依据。
14. 类别映射仅在有实质主线时回扣；无主线时按议题给可执行边界，禁止堆砌相学术语。`
    }
    if (method === 'zhougong') {
      return `
11. 这是周公解梦咨询，但当前占验数据无实质关键词/主题。禁止编造核心意象或传统象意。
12. 应诚实说明梦象信号尚不充分，落到醒后可执行小事，不得写成预言吉凶或恐吓断语。
13. 报告结尾仍须给出现实提醒；不得在 coreSignals 中写入虚构梦象或知识依据。
14. 类别映射仅在有实质梦象时回扣；无梦象时按议题给可执行提醒。`
    }
    if (method === 'liuyao') {
      return `
11. 这是六爻咨询，但当前占验数据无实质盘面信号。禁止编造本卦、变卦、动爻、世应、用神或应期。
12. 应诚实说明盘面信号尚不充分，围绕问题给出可执行的节奏/边界提醒，不得写成必然吉凶。
13. 不得在 coreSignals 中写入虚构六爻信号或知识依据；禁止用成功率百分比冒充定论。
14. 类别映射仅在有实质盘面时回扣；无盘时按议题给可执行提醒。`
    }
    if (method === 'qimen') {
      return `
11. 这是奇门咨询，但当前占验数据无实质盘面信号。禁止编造局数、九宫、值符值使、用神宫或门星断语。
12. 应诚实说明盘面信号尚不充分，围绕问题给出可执行的入口/边界提醒，不得写成必然吉凶。
13. 不得在 coreSignals 中写入虚构奇门信号或知识依据；禁止用成功率百分比冒充定论。
14. 类别映射仅在有实质盘面时回扣；无盘时按议题给可执行提醒。`
    }
    if (method === 'bazi') {
      return `
11. 这是八字咨询，但当前占验数据无实质盘面信号。禁止编造四柱、十神、强弱或用神方向。
12. 应诚实说明盘面信号尚不充分，围绕问题给出可执行的阶段观察提醒，不得写成命定宣判。
13. 不得在 coreSignals 中写入虚构命理信号或知识依据；禁止用成功率百分比冒充定论。
14. 类别映射仅在有实质盘面时回扣；无盘时按议题给可执行提醒。`
    }
  }
  return METHOD_PROMPT_INSTRUCTIONS[method] ?? ''
}

const buildKnowledgeContext = (method: ConsultationMethod, divinationData: unknown): string => {
  if (method === 'bazi') return `\n\n${buildBaziKnowledgePromptContext(divinationData)}`
  if (method === 'liuyao') return `\n\n${buildLiuyaoKnowledgePromptContext(divinationData)}`
  if (method === 'qimen') return `\n\n${buildQimenKnowledgePromptContext(divinationData)}`
  if (method === 'zhougong') return `\n\n${buildZhougongKnowledgePromptContext(divinationData)}`
  if (method === 'palmistry') return `\n\n${buildPalmistryKnowledgePromptContext(divinationData)}`
  return ''
}

/** 写入报告 prompt 的占验 JSON：剥离顶层/嵌套空壳本命佛与空性格数组 */
const sanitizeDivinationDataForPrompt = (
  method: ConsultationMethod,
  divinationData: unknown,
): unknown => {
  if (method !== 'bazi') return divinationData
  return omitBlankBaziDecorFields(divinationData)
}

export const buildConsultationReportPrompt = (
  intake: ConsultationIntake,
  method: ConsultationMethod,
  divinationData: unknown,
  retrievalTrace?: KnowledgeRetrievalTrace | null,
): string => {
  const label = methodLabel(method)
  const substantialFocusAreas = intake.focusAreas
    .map((item) => readSubstantialChartString(item))
    .filter((item): item is string => Boolean(item))
  const focusAreas = substantialFocusAreas.length > 0 ? substantialFocusAreas.join('、') : '未特别指定'
  const question = readSubstantialChartString(intake.question) || '（问题未提供有效描述）'
  const background = readSubstantialChartString(intake.background) || '未提供'
  const dataJson = JSON.stringify(sanitizeDivinationDataForPrompt(method, divinationData), null, 2)
  const methodSpecificInstructions = buildMethodSpecificInstructions(method, divinationData)
  const knowledgeContext = buildKnowledgeContext(method, divinationData)
  const retrievalContext = buildRetrievalPromptContext(retrievalTrace)
  const categoryFocusHint = buildCategoryFocusHint(method, intake.category, divinationData)
  const categoryActionHint = buildCategoryActionHint(intake.category)
  const hidden = categoryHiddenFactors(intake.category)[0]
  const categoryHiddenHint = `隐性因素提示：${hidden}。hiddenFactors 应贴合该议题，勿写空泛套话。`
  const styleHint = preferredStylePromptHint(intake.preferredStyle)
  const readingBoundaryHint = readingBoundaryPromptHint(method)
  const guardianBuddhaHint =
    method === 'bazi' ? buildBaziUnsetGuardianBuddhaHint(divinationData) : ''

  return `你是一位专业的东方术数咨询顾问，擅长把六爻、奇门、八字、周公解梦、手相等东方占验体系转化为温和、清晰、可执行的现实建议。

请基于以下用户资料与起盘/占验数据，生成一份咨询报告。

用户问题：${question}
用户背景：${background}
关注重点：${focusAreas}
采用方法：${label}
${categoryFocusHint}
${categoryActionHint}
${categoryHiddenHint}
${styleHint}
${readingBoundaryHint}
占验数据 JSON：
${dataJson}
${knowledgeContext}${retrievalContext}${guardianBuddhaHint ? `\n\n${guardianBuddhaHint}` : ''}

硬性要求：
1. 必须使用简体中文。
2. 不得制造恐慌，不得使用恐吓式表达；必须遵守上方阅读边界。
3. 不得做绝对承诺，不得声称结果一定发生。
4. 不得给出医疗、法律、投资方面的确定性判断；如涉及相关事项，必须提醒用户咨询合格专业人士并以现实证据为准。
5. 报告前半部分要解释术数依据：说明从哪些信号、结构、象意或数据判断当前趋势。
6. 报告后半部分要把判断转化为现实行动建议：包括立即行动、短期安排、应避免事项与时间窗口。
7. 每一个关键结论都必须给出对应依据，不能只有结论没有理由。
8. 使用术数术语时，术语后必须追加白话解释，让普通用户能读懂。
9. 行动建议必须是可执行动作，包含具体做法、节奏或边界；不要只写“保持冷静”“顺其自然”。
10. actionPlan、timeline、hiddenFactors、riskWarnings 必须贴合议题类别，落实“议题行动对齐”，禁止套用与议题无关的通用空话。
11. 只输出严格 JSON，不要输出 Markdown，不要使用代码围栏，不要添加 JSON 之外的任何文字。
 ${methodSpecificInstructions}

本次回复必须输出以下 JSON 结构，字段名不可增删，数组必须输出字符串数组：
{
  "summary": {
    "title": "string",
    "conclusion": "string",
    "confidence": "偏强 | 中等 | 需观察"
  },
  "divinationBasis": {
    "method": "${method}",
    "methodLabel": "${label}",
    "coreSignals": ["string"],
    "explanation": "string"
  },
  "situation": {
    "currentState": "string",
    "hiddenFactors": ["string"],
    "opportunity": "string",
    "obstacle": "string"
  },
  "riskWarnings": ["string"],
  "actionPlan": {
    "immediate": ["string"],
    "shortTerm": ["string"],
    "avoid": ["string"]
  },
  "timeline": {
    "sevenDays": "string",
    "thirtyDays": "string",
    "ninetyDays": "string"
  },
  "followUpSuggestions": ["string"]
}`
}
