import { readNamedPillarBranch, readNamedDayGanZhi, readSubstantialChartString, readYaoBranches } from '../games/shared/chartString'
/**
 * 大师数据服务
 * 负责加载和管理AI占卜大师的配置数据
 */

import type { Master } from '../types';
import type { MasterConfig, ExtendedMaster, GamePromptConfig } from './types';
import axios from 'axios';
import { useAppStore } from '../core/store';
import { 
  DEEPSEEK_CONFIG,
  buildChatApiUrl,
  buildModelsListUrl,
  getModelName,
  isValidApiKeyFormat,
  isSupportedImageType,
  isValidFileSize,
  getActiveApiKey,
  hasValidApiKey
} from './config';
import { getGamePrompt, isGameTypeSupported } from './prompts';
import { getConsultationPreferences } from '../core/consultationPreferences'
import { buildCategoryActionHint } from '../consultation/categoryActionPlan'
import { preferredStylePromptHint } from '../consultation/preferredStyle'
import { readingBoundaryPromptHint } from '../consultation/methodReadingBoundaryCopy'
import { buildCategoryFocusHint } from '../consultation/prompt'
import type { ConsultationMethod } from '../consultation/types'
import { inferGameConsultationCategory } from '../games/inferGameCategory'
import { buildBaziKnowledgePromptContext } from '../knowledge/baziPromptContext'
import { buildLiuyaoKnowledgePromptContext } from '../knowledge/liuyaoPromptContext'
import { buildPalmistryKnowledgePromptContext } from '../knowledge/palmistryPromptContext'
import { buildQimenKnowledgePromptContext } from '../knowledge/qimenPromptContext'
import { buildZhougongKnowledgePromptContext } from '../knowledge/zhougongPromptContext'
import { hasValidPalmistryChartSignal } from '../games/palmistry/mainLineAnchor'
import { hasValidDreamChartSignal } from '../games/zhougong/dreamAnchor'
import { hasValidLiuyaoChartSignal } from '../games/liuyao/chartAnchor'
import { hasValidQimenChartSignal } from '../games/qimen/chartAnchor'
import { hasBaziSkippedReason, hasValidBaziChartSignal } from '../games/bazi/chartAnchor'
import { buildBaziUnsetGuardianBuddhaHint, omitBlankBaziDecorFields } from '../games/bazi/guardianBuddhaHint'
import { findBaziDayHourRelation } from '../games/bazi/engine/dayHourRelation'
import { findBaziDayMonthRelation } from '../games/bazi/engine/dayMonthRelation'
import { findBaziDayYearRelation } from '../games/bazi/engine/dayYearRelation'
import { findBaziMonthHourRelation } from '../games/bazi/engine/monthHourRelation'
import { findBaziYearMonthRelation } from '../games/bazi/engine/yearMonthRelation'
import { findBaziYearHourRelation } from '../games/bazi/engine/yearHourRelation'
import { baziKongWangPillarLabel, findBaziKongWang } from '../games/bazi/engine/kongWang'
import { findLiuyaoKongWang } from '../games/liuyao/kongWang'
import { findLiuyaoDayPo } from '../games/liuyao/dayPo'
import { findLiuyaoDayBanHe } from '../games/liuyao/dayBanHe'
import { findLiuyaoHuaJinTui } from '../games/liuyao/huaJinTui'
import { findLiuyaoMonthBanHe } from '../games/liuyao/monthBanHe'
import { findLiuyaoMonthPo } from '../games/liuyao/monthPo'
import { findLiuyaoDayHai } from '../games/liuyao/dayHai'
import { findLiuyaoDayXing } from '../games/liuyao/dayXing'
import { findLiuyaoMonthXing } from '../games/liuyao/monthXing'
import { findLiuyaoMonthHai } from '../games/liuyao/monthHai'
import { findLiuyaoSanHe } from '../games/liuyao/sanHe'
import { findLiuyaoWorldResponseRelation } from '../games/liuyao/worldResponseRelation'
import { readQimenDutyChief, readQimenDutyDoor } from '../games/qimen/dutyAnchor'
import { findQimenDoorPressure, findQimenFanYinPalace, findQimenFuYinPalace, findQimenHourKongWang, findQimenJiXing, findQimenRuMu, findQimenStarPressure, formatQimenFanYinLabel, formatQimenPalaceLabel, toQimenPalaceLites } from '../games/qimen/yinYangPattern'

/** 解盘 API 返回：空白/仅标点壳视为无效，禁止当作成文解盘 */
export const requireSubstantialAnalysisText = (value: unknown, emptyMessage: string): string => {
  const text = readSubstantialChartString(value)
  if (!text) throw new Error(emptyMessage)
  return text
}

// 🚀 流式响应控制开关 - 在这里修改即可控制全局行为
const ENABLE_STREAMING = false; // true: 使用SSE流式API, false: 使用标准API+前端模拟流式效果

const DEEPSEEK_SERVER_ROUTES = {
  generate: '/api/deepseek/generate',
  stream: '/api/deepseek/stream',
  vision: '/api/deepseek/vision',
  visionStream: '/api/deepseek/vision-stream',
  imageGeneration: '/api/deepseek/image-generation',
} as const


/**
 * 从public目录加载大师配置数据
 * @returns Promise<Master[]> 大师列表
 * @throws 当配置文件加载失败或格式错误时抛出异常
 */
export async function fetchMasters(): Promise<Master[]> {
  try {
    const response = await fetch('/masters/config.json');
    
    if (!response.ok) {
      throw new Error(`HTTP错误: ${response.status} ${response.statusText}`);
    }
    
    const config: MasterConfig = await response.json();
    
    // 验证配置文件格式
    if (!config || !Array.isArray(config.masters)) {
      throw new Error('配置文件格式错误：缺少masters数组');
    }
    
    // 验证每个大师的必需字段
    for (const master of config.masters) {
      if (!master.id || !master.name || !master.description || !master.prompt) {
        throw new Error(`大师配置不完整：${master.id || '未知ID'}`);
      }
    }
    
    console.log(`成功加载 ${config.masters.length} 个大师配置`);
    return config.masters;
    
  } catch (error) {
    console.error('加载大师配置失败:', error);
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('网络错误：无法加载大师配置文件');
    }
    
    throw error;
  }
}

/**
 * 根据ID查找特定大师
 * @param masters 大师列表
 * @param id 大师ID
 * @returns Master | undefined
 */
export function findMasterById(masters: Master[], id: string): Master | undefined {
  return masters.find(master => master.id === id);
}

/**
 * 获取默认大师（优先选择周文王，否则第一个大师）
 * @param masters 大师列表
 * @returns Master | null
 */
export function getDefaultMaster(masters: Master[]): Master | null {
  if (masters.length === 0) return null;
  
  // 优先选择周文王
  const zhouwenwang = masters.find(master => master.id === 'zhouwenwang');
  if (zhouwenwang) return zhouwenwang;
  
  // 否则返回第一个大师
  return masters[0];
}

/**
 * 验证大师对象是否有效
 * @param master 大师对象
 * @returns boolean
 */
export function isValidMaster(master: unknown): master is Master {
  const candidate = master as Partial<Record<keyof Master, unknown>>;

  return (
    Boolean(master) &&
    typeof master === 'object' &&
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.description === 'string' &&
    typeof candidate.prompt === 'string' &&
    candidate.id.length > 0 &&
    candidate.name.length > 0 &&
    candidate.description.length > 0 &&
    candidate.prompt.length > 0
  );
}

/**
 * DeepSeek 大模型 API 响应接口（OpenAI 风格）
 */
interface ArkResponse {
  choices: Array<{
    message?: {
      content?: string;
    };
    delta?: {
      content?: string;
    };
    finish_reason?: string | null;
  }>;
  usage?: Record<string, unknown>;
}

type UserInfo = Record<string, unknown> | null;

/**
 * DeepSeek 大模型 API 错误响应接口
 */
interface ArkErrorResponse {
  error?: {
    code?: string | number;
    message?: string;
    type?: string;
  };
}

/**
 * 与咨询主路径同源：按游戏类型注入结构化知识上下文
 */
export function buildGameKnowledgePromptContext(gameType: string, divinationData: unknown): string {
  if (gameType === 'liuyao') return buildLiuyaoKnowledgePromptContext(divinationData, 'game')
  if (gameType === 'qimen') return buildQimenKnowledgePromptContext(divinationData, 'game')
  if (gameType === 'bazi') return buildBaziKnowledgePromptContext(divinationData, 'game')
  if (gameType === 'zhougong') return buildZhougongKnowledgePromptContext(divinationData, 'game')
  if (gameType === 'palmistry') return buildPalmistryKnowledgePromptContext(divinationData, 'game')
  return ''
}

/** 游戏手相：无实质主线时禁止模板驱动的假识别 */
export function buildPalmistryBlankChartHint(divinationData: unknown): string {
  if (hasValidPalmistryChartSignal(divinationData)) return ''
  return '程序主线约束：当前无实质主线字段。禁止编造生命线/智慧线/感情线识别结果；若图片无可识别手相，请提醒用户上传手相图，并只给可执行边界提醒（非医疗诊断）。'
}

/** 游戏解梦：无实质关键词/主题时禁止模板驱动的假意象 */
export function buildZhougongBlankChartHint(divinationData: unknown): string {
  if (hasValidDreamChartSignal(divinationData)) return ''
  return '程序梦象约束：当前无实质关键词/主题。禁止编造核心意象或传统象意；诚实说明梦象信号尚不充分，落到醒后可执行小事（非预言）。'
}

/** 游戏六爻：无实质盘面时禁止模板驱动的假卦象 */
export function buildLiuyaoBlankChartHint(divinationData: unknown): string {
  if (hasValidLiuyaoChartSignal(divinationData)) return ''
  return '程序盘面约束：当前无实质六爻盘面信号。禁止编造本卦、变卦、动爻、世应、用神或应期；诚实说明盘面信号尚不充分，按议题给可执行提醒。'
}

/** 游戏奇门：无实质盘面时禁止模板驱动的假局 */
export function buildQimenBlankChartHint(divinationData: unknown): string {
  if (hasValidQimenChartSignal(divinationData)) return ''
  return '程序盘面约束：当前无实质奇门盘面信号。禁止编造局数、九宫、值符值使、用神宫或门星断语；诚实说明盘面信号尚不充分，按议题给可执行提醒。'
}

/** 游戏八字：跳过排盘或无实质盘面时禁止模板驱动的假四柱 */
export function buildBaziBlankChartHint(divinationData: unknown): string {
  if (hasBaziSkippedReason(divinationData)) {
    return '程序盘面约束：出生信息不足，八字盘尚未生成。禁止编造四柱、十神、强弱或用神方向；先提示补全出生信息，再按议题给可执行提醒。'
  }
  if (hasValidBaziChartSignal(divinationData)) return ''
  return '程序盘面约束：当前无实质八字盘面信号。禁止编造四柱、十神、强弱或用神方向；诚实说明盘面信号尚不充分，按议题给可执行提醒。'
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** @deprecated 请从 games/bazi/guardianBuddhaHint 导入；此处再导出保持旧测试兼容 */
export { buildBaziUnsetGuardianBuddhaHint } from '../games/bazi/guardianBuddhaHint'

/** 六爻游戏解盘：程序世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合与日/月半合约束，禁止臆造 */
export function buildLiuyaoProgramPatternHint(divinationData: unknown): string {
  if (
    !isRecord(divinationData) ||
    typeof divinationData.worldYao !== 'number' ||
    typeof divinationData.responseYao !== 'number' ||
    !Array.isArray(divinationData.yaoBranches)
  ) {
    return '程序格局约束：本次未提供世应/纳甲字段，禁止凭印象写世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合或日/月半合。'
  }
  const yaoBranches = readYaoBranches(divinationData.yaoBranches)
  if (!yaoBranches) {
    return '程序格局约束：本次未提供有效纳甲地支，禁止凭印象写世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合或日/月半合。'
  }
  const useGod = isRecord(divinationData.useGod) ? divinationData.useGod : null
  const useGodYaoPositions =
    useGod && Array.isArray(useGod.yaoPositions)
      ? useGod.yaoPositions.filter((item): item is number => typeof item === 'number')
      : undefined
  const relation = findLiuyaoWorldResponseRelation({
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
  })
  const kongWang = findLiuyaoKongWang({
    dayGanZhi: readSubstantialChartString(divinationData.dayGanZhi),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const monthPo = findLiuyaoMonthPo({
    monthBranch: readSubstantialChartString(divinationData.monthBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const dayPo = findLiuyaoDayPo({
    dayBranch: readSubstantialChartString(divinationData.dayBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const changedRelationsForHua = Array.isArray(divinationData.changedRelations)
    ? divinationData.changedRelations.filter(
        (
          item,
        ): item is {
          yaoPosition: number
          originalBranch: string
          changedBranch: string
        } =>
          isRecord(item) &&
          typeof item.yaoPosition === 'number' &&
          typeof item.originalBranch === 'string' &&
          typeof item.changedBranch === 'string',
      )
    : undefined
  const huaJinTui = findLiuyaoHuaJinTui({
    movingLines: Array.isArray(divinationData.movingLines)
      ? divinationData.movingLines.filter((item): item is number => typeof item === 'number')
      : undefined,
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    changedRelations: changedRelationsForHua,
    useGodYaoPositions,
  })
  const dayHai = findLiuyaoDayHai({
    dayBranch: readSubstantialChartString(divinationData.dayBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const monthHai = findLiuyaoMonthHai({
    monthBranch: readSubstantialChartString(divinationData.monthBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const dayXing = findLiuyaoDayXing({
    dayBranch: readSubstantialChartString(divinationData.dayBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const monthXing = findLiuyaoMonthXing({
    monthBranch: readSubstantialChartString(divinationData.monthBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const sanHe = findLiuyaoSanHe({
    dayBranch: readSubstantialChartString(divinationData.dayBranch),
    monthBranch: readSubstantialChartString(divinationData.monthBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const dayBanHe = findLiuyaoDayBanHe({
    dayBranch: readSubstantialChartString(divinationData.dayBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const monthBanHe = findLiuyaoMonthBanHe({
    monthBranch: readSubstantialChartString(divinationData.monthBranch),
    worldYao: divinationData.worldYao,
    responseYao: divinationData.responseYao,
    yaoBranches,
    useGodYaoPositions,
  })
  const lines: string[] = ['程序格局约束（须遵守）：']
  if (relation) {
    lines.push(
      relation.kind === '六冲'
        ? `- 程序世应六冲：世${relation.worldBranch}与应${relation.responseBranch}相冲；白话是互动易顶牛，先降压对齐再试探；不得写成必然对抗失败。`
        : relation.kind === '六害'
          ? `- 程序世应六害：世${relation.worldBranch}与应${relation.responseBranch}相害；白话是互动易暗耗牵制，先降压对齐再试探；不得写成必然失败或绝对凶。`
          : relation.kind === '相刑'
            ? `- 程序世应相刑：世${relation.worldBranch}与应${relation.responseBranch}相刑；白话是互动易别扭耗力，先降压对齐再试探；不得写成必然失败或绝对凶。`
            : `- 程序世应六合：世${relation.worldBranch}与应${relation.responseBranch}相合；白话是互动易同频，先小范围确认再加码；不得写成必然顺利。`,
    )
  }
  if (kongWang) {
    lines.push(
      `- 程序空亡：${kongWang.role}${kongWang.yaoPosition}爻${kongWang.branch}落${kongWang.xunShou}旬空；白话是试探力偏虚，先验证再加压；不得写成必然无效或必然失败。`,
    )
  }
  if (monthPo) {
    lines.push(
      `- 程序月破：${monthPo.role}${monthPo.yaoPosition}爻${monthPo.yaoBranch}逢月建${monthPo.monthBranch}冲；白话是关键爻易受月令冲击，先稳住再加压；不得写成必然失败或绝对凶。`,
    )
  }
  if (dayPo) {
    lines.push(
      `- 程序日破：${dayPo.role}${dayPo.yaoPosition}爻${dayPo.yaoBranch}逢日辰${dayPo.dayBranch}冲；白话是关键爻当日易受冲击，先稳住再加压；不得写成必然失败或绝对凶。`,
    )
  }
  if (huaJinTui) {
    lines.push(
      huaJinTui.kind === '化进'
        ? `- 程序化进：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}；白话是趋势偏增强，可小步加压验证；不得写成必然顺利或绝对吉。`
        : `- 程序化退：${huaJinTui.role}${huaJinTui.yaoPosition}爻${huaJinTui.originalBranch}→${huaJinTui.changedBranch}；白话是趋势偏减弱，先稳住再加压；不得写成必然失败或绝对凶。`,
    )
  }
  if (dayHai) {
    lines.push(
      `- 程序日害：${dayHai.role}${dayHai.yaoPosition}爻${dayHai.yaoBranch}逢日辰${dayHai.dayBranch}六害；白话是互动易暗耗牵制，先降压对齐再试探；不得写成必然失败或绝对凶。`,
    )
  }
  if (monthHai) {
    lines.push(
      `- 程序月害：${monthHai.role}${monthHai.yaoPosition}爻${monthHai.yaoBranch}逢月建${monthHai.monthBranch}六害；白话是互动易暗耗牵制，先降压对齐再试探；不得写成必然失败或绝对凶。`,
    )
  }
  if (dayXing) {
    lines.push(
      `- 程序日刑：${dayXing.role}${dayXing.yaoPosition}爻${dayXing.yaoBranch}逢日辰${dayXing.dayBranch}相刑；白话是互动易别扭耗力，先降压对齐再试探；不得写成必然失败或绝对凶。`,
    )
  }
  if (monthXing) {
    lines.push(
      `- 程序月刑：${monthXing.role}${monthXing.yaoPosition}爻${monthXing.yaoBranch}逢月建${monthXing.monthBranch}相刑；白话是互动易别扭耗力，先降压对齐再试探；不得写成必然失败或绝对凶。`,
    )
  }
  if (sanHe) {
    lines.push(
      `- 程序三合：${sanHe.role}${sanHe.yaoPosition}爻${sanHe.yaoBranch}与日辰${sanHe.dayBranch}、月建${sanHe.monthBranch}成${sanHe.label}；白话是力量易成局呼应，先小范围确认再加码；不得写成必然顺利或绝对吉。`,
    )
  }
  if (dayBanHe) {
    lines.push(
      `- 程序日半合：${dayBanHe.role}${dayBanHe.yaoPosition}爻${dayBanHe.yaoBranch}逢日辰${dayBanHe.dayBranch}半合；白话是互动易半合呼应，先小范围确认再加码；不得写成必然顺利或绝对吉。`,
    )
  }
  if (monthBanHe) {
    lines.push(
      `- 程序月半合：${monthBanHe.role}${monthBanHe.yaoPosition}爻${monthBanHe.yaoBranch}逢月建${monthBanHe.monthBranch}半合；白话是互动易半合呼应，先小范围确认再加码；不得写成必然顺利或绝对吉。`,
    )
  }
  if (!relation && !kongWang && !monthPo && !dayPo && !huaJinTui && !dayHai && !monthHai && !dayXing && !monthXing && !sanHe && !dayBanHe && !monthBanHe) {
    lines.push(
      '- 本次盘面未检出世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合或日/月半合，禁止凭印象写六冲、六合、六害、相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合或日/月半合。',
    )
  }
  return lines.join('\n')
}

/** 八字游戏解盘：程序柱支冲合与空亡约束，禁止臆造 */
export function buildBaziProgramPatternHint(divinationData: unknown): string {
  if (!isRecord(divinationData)) {
    return '程序格局约束：本次未提供四柱字段，禁止凭印象写日月/日时/年日/月时/年月/年时六冲/六合/六害/相刑/半合或空亡。'
  }
  const readPillarBranch = (pillar: 'year' | 'month' | 'day' | 'hour'): string | undefined =>
    readNamedPillarBranch(divinationData, pillar)
  const readDayGanZhi = (): string | undefined => readNamedDayGanZhi(divinationData)
  const dayBranch = readPillarBranch('day')
  const monthBranch = readPillarBranch('month')
  const hourBranch = readPillarBranch('hour')
  const yearBranch = readPillarBranch('year')
  const dayGanZhi = readDayGanZhi()
  if (!dayBranch || !dayGanZhi) {
    return '程序格局约束：本次未提供日柱，禁止凭印象写日月/日时/年日/月时/年月/年时六冲/六合/六害/相刑/半合或空亡。'
  }
  const dayMonthRelation = findBaziDayMonthRelation({ dayBranch, monthBranch })
  const dayHourRelation = findBaziDayHourRelation({ dayBranch, hourBranch })
  const dayYearRelation = findBaziDayYearRelation({ dayBranch, yearBranch })
  const monthHourRelation = findBaziMonthHourRelation({ monthBranch, hourBranch })
  const yearMonthRelation = findBaziYearMonthRelation({ yearBranch, monthBranch })
  const yearHourRelation = findBaziYearHourRelation({ yearBranch, hourBranch })
  const kongWang = findBaziKongWang({
    dayGanZhi,
    yearBranch,
    monthBranch,
    hourBranch,
  })
  const lines: string[] = ['程序格局约束（须遵守）：']
  if (dayMonthRelation) {
    lines.push(
      dayMonthRelation.kind === '六冲'
        ? `- 程序日月六冲：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相冲；白话是阶段内外易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : dayMonthRelation.kind === '六害'
          ? `- 程序日月六害：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相害；白话是阶段内外易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : dayMonthRelation.kind === '相刑'
            ? `- 程序日月相刑：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相刑；白话是阶段内外易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : dayMonthRelation.kind === '半合'
              ? `- 程序日月半合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}半合；白话是阶段内外易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序日月六合：日${dayMonthRelation.dayBranch}与月${dayMonthRelation.monthBranch}相合；白话是阶段内外易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (dayHourRelation) {
    lines.push(
      dayHourRelation.kind === '六冲'
        ? `- 程序日时六冲：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相冲；白话是当日内外节奏易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : dayHourRelation.kind === '六害'
          ? `- 程序日时六害：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相害；白话是当日内外节奏易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : dayHourRelation.kind === '相刑'
            ? `- 程序日时相刑：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相刑；白话是当日内外节奏易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : dayHourRelation.kind === '半合'
              ? `- 程序日时半合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}半合；白话是当日内外节奏易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序日时六合：日${dayHourRelation.dayBranch}与时${dayHourRelation.hourBranch}相合；白话是当日内外节奏易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (dayYearRelation) {
    lines.push(
      dayYearRelation.kind === '六冲'
        ? `- 程序年日六冲：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相冲；白话是长线内外易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : dayYearRelation.kind === '六害'
          ? `- 程序年日六害：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相害；白话是长线内外易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : dayYearRelation.kind === '相刑'
            ? `- 程序年日相刑：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相刑；白话是长线内外易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : dayYearRelation.kind === '半合'
              ? `- 程序年日半合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}半合；白话是长线内外易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序年日六合：日${dayYearRelation.dayBranch}与年${dayYearRelation.yearBranch}相合；白话是长线内外易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (monthHourRelation) {
    lines.push(
      monthHourRelation.kind === '六冲'
        ? `- 程序月时六冲：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相冲；白话是落地节奏易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : monthHourRelation.kind === '六害'
          ? `- 程序月时六害：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相害；白话是落地节奏易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : monthHourRelation.kind === '相刑'
            ? `- 程序月时相刑：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相刑；白话是落地节奏易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : monthHourRelation.kind === '半合'
              ? `- 程序月时半合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}半合；白话是落地节奏易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序月时六合：月${monthHourRelation.monthBranch}与时${monthHourRelation.hourBranch}相合；白话是落地节奏易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (yearMonthRelation) {
    lines.push(
      yearMonthRelation.kind === '六冲'
        ? `- 程序年月六冲：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相冲；白话是背景与阶段易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : yearMonthRelation.kind === '六害'
          ? `- 程序年月六害：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相害；白话是背景与阶段易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : yearMonthRelation.kind === '相刑'
            ? `- 程序年月相刑：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相刑；白话是背景与阶段易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : yearMonthRelation.kind === '半合'
              ? `- 程序年月半合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}半合；白话是背景与阶段易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序年月六合：年${yearMonthRelation.yearBranch}与月${yearMonthRelation.monthBranch}相合；白话是背景与阶段易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (yearHourRelation) {
    lines.push(
      yearHourRelation.kind === '六冲'
        ? `- 程序年时六冲：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相冲；白话是背景与落地易顶牛，先降压对齐再小步调整；不得写成必然对抗失败或每日运势。`
        : yearHourRelation.kind === '六害'
          ? `- 程序年时六害：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相害；白话是背景与落地易暗耗牵制，先降压对齐再小步调整；不得写成必然失败或每日运势。`
          : yearHourRelation.kind === '相刑'
            ? `- 程序年时相刑：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相刑；白话是背景与落地易别扭耗力，先降压对齐再小步调整；不得写成必然失败或每日运势。`
            : yearHourRelation.kind === '半合'
              ? `- 程序年时半合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}半合；白话是背景与落地易半合呼应，先小范围确认再加码；不得写成必然顺利或每日运势。`
              : `- 程序年时六合：年${yearHourRelation.yearBranch}与时${yearHourRelation.hourBranch}相合；白话是背景与落地易同频，先小范围确认再加码；不得写成必然顺利或每日运势。`,
    )
  }
  if (kongWang) {
    lines.push(
      `- 程序空亡：${baziKongWangPillarLabel(kongWang.pillar)}支${kongWang.branch}落${kongWang.xunShou}旬空；白话是试探力偏虚，先验证再加压；不得写成必然无效或每日运势。`,
    )
  }
  if (
    !dayMonthRelation &&
    !dayHourRelation &&
    !dayYearRelation &&
    !monthHourRelation &&
    !yearMonthRelation &&
    !yearHourRelation &&
    !kongWang
  ) {
    lines.push(
      '- 本次盘面未检出日月/日时/年日/月时/年月/年时六冲/六合/六害/相刑/半合或空亡，禁止凭印象写日月/日时/年日/月时/年月/年时冲合刑害半合或空亡。',
    )
  }
  return lines.join('\n')
}

/** 奇门游戏解盘：程序伏吟/反吟/门迫/星迫/空亡/击刑/入墓约束，禁止臆造 */
export function buildQimenProgramPatternHint(divinationData: unknown): string {
  if (!isRecord(divinationData) || !Array.isArray(divinationData.palaces)) {
    return '程序格局约束：本次未提供九宫盘面字段，禁止凭印象写伏吟/反吟/门迫/星迫/空亡、击刑或入墓。'
  }
  const palaceLites = toQimenPalaceLites(divinationData.palaces)
  const fuYin = findQimenFuYinPalace(palaceLites)
  const fanYin = findQimenFanYinPalace(palaceLites)
  const doorPressure = findQimenDoorPressure(palaceLites, {
    dutyDoor: readQimenDutyDoor(divinationData.dutyDoor) ?? undefined,
    zhiShiPalace:
      typeof divinationData.zhiShiPalace === 'number' ? divinationData.zhiShiPalace : undefined,
  })
  const starPressure = findQimenStarPressure(palaceLites, {
    dutyChief: readQimenDutyChief(divinationData.dutyChief) ?? undefined,
    zhiFuPalace:
      typeof divinationData.zhiFuPalace === 'number' ? divinationData.zhiFuPalace : undefined,
  })
  const kongWang = findQimenHourKongWang({
    xunShou: readSubstantialChartString(divinationData.xunShou),
    hourGanZhi: readSubstantialChartString(divinationData.hour),
  })
  const usefulGod = isRecord(divinationData.usefulGod) ? divinationData.usefulGod : null
  const patternOptions = {
    usefulGodPalace:
      usefulGod && typeof usefulGod.palacePosition === 'number' ? usefulGod.palacePosition : undefined,
    zhiShiPalace:
      typeof divinationData.zhiShiPalace === 'number' ? divinationData.zhiShiPalace : undefined,
    zhiFuPalace:
      typeof divinationData.zhiFuPalace === 'number' ? divinationData.zhiFuPalace : undefined,
  }
  const jiXing = findQimenJiXing(palaceLites, patternOptions)
  const ruMu = findQimenRuMu(palaceLites, patternOptions)
  const lines: string[] = ['程序格局约束（须遵守）：']
  const fuYinLabel = fuYin ? formatQimenPalaceLabel(fuYin) : null
  if (fuYinLabel) {
    lines.push(
      `- 程序伏吟：${fuYinLabel}天地盘同干；白话是节奏易原地打转，先换入口再加压；不得写成必然失败。`,
    )
  }
  if (fanYin) {
    const fanYinLabel = formatQimenFanYinLabel(fanYin)
    if (fanYinLabel) {
      lines.push(
        `- 程序反吟：${fanYinLabel}；白话是节奏易对冲拉扯，先降压换入口再试探；不得写成必然失败。`,
      )
    }
  }
  if (doorPressure) {
    const palaceName = formatQimenPalaceLabel(doorPressure.palace)
    if (palaceName) {
      lines.push(
        `- 程序门迫：${doorPressure.door}临${palaceName}（${doorPressure.doorElement}克${doorPressure.palaceElement}）；白话是入口受阻感偏强，先放缓加压再换入口；不得写成必然失败。`,
      )
    }
  }
  if (starPressure) {
    const palaceName = formatQimenPalaceLabel(starPressure.palace)
    if (palaceName) {
      lines.push(
        `- 程序星迫：${starPressure.star}临${palaceName}（${starPressure.starElement}克${starPressure.palaceElement}）；白话是策略锚点受阻感偏强，先降压换策略口再试探；不得写成必然失败。`,
      )
    }
  }
  if (kongWang) {
    lines.push(
      `- 程序空亡：时支${kongWang.hourBranch}落${kongWang.xunShou}旬空；白话是试探力偏虚，先验证再加压；不得写成必然无效或必然失败。`,
    )
  }
  if (jiXing) {
    const palaceName = formatQimenPalaceLabel(jiXing.palace)
    if (palaceName) {
      lines.push(
        `- 程序击刑：天盘${jiXing.stem}临${palaceName}；白话是节奏易卡顿受制，先降压换入口再小范围试探；不得写成必然失败或绝对凶。`,
      )
    }
  }
  if (ruMu) {
    const palaceName = formatQimenPalaceLabel(ruMu.palace)
    if (palaceName) {
      lines.push(
        `- 程序入墓：天盘${ruMu.stem}临${palaceName}；白话是力量易被收束，先稳住再小范围试探；不得写成必然困死或绝对凶。`,
      )
    }
  }
  if (!fuYin && !fanYin && !doorPressure && !starPressure && !kongWang && !jiXing && !ruMu) {
    lines.push(
      '- 本次盘面未检出伏吟/反吟/门迫/星迫/空亡、击刑或入墓，禁止凭印象写伏吟、反吟、门迫、星迫、空亡、击刑或入墓。',
    )
  }
  return lines.join('\n')
}

const asGameConsultationMethod = (gameType: string): ConsultationMethod | null => {
  if (
    gameType === 'liuyao' ||
    gameType === 'qimen' ||
    gameType === 'bazi' ||
    gameType === 'zhougong' ||
    gameType === 'palmistry'
  ) {
    return gameType
  }
  return null
}

/** 游戏解盘：本机表达风格 + 议题消歧/行动（与咨询 prompt 同源） */
export function buildGamePreferencePromptHints(
  gameType: string,
  userInfo?: UserInfo,
  divinationData?: unknown,
): string {
  const method = asGameConsultationMethod(gameType)
  if (!method) return ''

  let prefs: ReturnType<typeof getConsultationPreferences>
  try {
    prefs = getConsultationPreferences()
  } catch {
    prefs = {
      preferredStyle: 'professional',
      focusAreas: [],
      lastCategory: null,
      lastMethod: null,
    }
  }

  const question =
    userInfo && typeof userInfo === 'object' && typeof userInfo.question === 'string'
      ? userInfo.question
      : ''
  const substantialQuestion = readSubstantialChartString(question)
  const category =
    method === 'zhougong'
      ? 'dream'
      : method === 'palmistry'
        ? 'fortune'
        : substantialQuestion
          ? inferGameConsultationCategory(substantialQuestion)
          : 'fortune'

  return [
    preferredStylePromptHint(prefs.preferredStyle),
    buildCategoryFocusHint(method, category, divinationData),
    buildCategoryActionHint(category),
  ].join('\n')
}

/** 游戏解盘阅读边界：与 MethodReadingBoundary 五法 BODY 同源 */
export const buildGameReadingBoundarySuffix = (gameType: string): string => {
  const method =
    gameType === 'liuyao' ||
    gameType === 'qimen' ||
    gameType === 'bazi' ||
    gameType === 'zhougong' ||
    gameType === 'palmistry'
      ? gameType
      : null
  if (!method) return ''
  const hint = readingBoundaryPromptHint(method)
  if (!hint) return ''
  return `\n\n**阅读边界（必须遵守）**：\n- ${hint}\n- 禁止用成功率/吉利程度等百分比冒充定论；改为可观察条件与可撤回小动作\n- 优先落到用户本周可执行的 1-2 个小动作与应避免事项`
}

/** @deprecated 保留导出名供旧断言；请优先用 buildGameReadingBoundarySuffix */
export const GAME_READING_BOUNDARY_SUFFIX = buildGameReadingBoundarySuffix('liuyao')

export function buildMasterAnalysisPrompt(master: Master, divinationData: unknown, gameType?: string, userInfo?: UserInfo): string {
  return buildPrompt(master, divinationData, gameType, userInfo)
}

/**
 * 构建AI分析提示词
 * @param master 选中的大师
 * @param divinationData 占卜数据
 * @param gameType 游戏类型（如：liuyao, qimen, palmistry）
 * @param userInfo 用户信息（可选）
 * @returns 完整的提示词
 */
function buildPrompt(master: Master, divinationData: unknown, gameType?: string, userInfo?: UserInfo): string {
  let prompt = master.prompt;
  
  // 根据游戏类型添加特定的提示词
  if (gameType) {
    const gamePrompt = getGameSpecificPrompt(master, gameType, userInfo);
    if (gamePrompt) {
      prompt += '\n\n' + gamePrompt;
    }
    const knowledge = buildGameKnowledgePromptContext(gameType, divinationData)
    if (knowledge) {
      prompt += '\n\n' + knowledge
    }
    if (gameType === 'palmistry') {
      const palmHint = buildPalmistryBlankChartHint(divinationData)
      if (palmHint) prompt += '\n\n' + palmHint
    }
    if (gameType === 'zhougong') {
      const dreamHint = buildZhougongBlankChartHint(divinationData)
      if (dreamHint) prompt += '\n\n' + dreamHint
    }
    if (gameType === 'liuyao') {
      const liuyaoBlank = buildLiuyaoBlankChartHint(divinationData)
      if (liuyaoBlank) prompt += '\n\n' + liuyaoBlank
    }
    if (gameType === 'qimen') {
      const qimenBlank = buildQimenBlankChartHint(divinationData)
      if (qimenBlank) prompt += '\n\n' + qimenBlank
    }
    if (gameType === 'bazi') {
      const baziBlank = buildBaziBlankChartHint(divinationData)
      if (baziBlank) prompt += '\n\n' + baziBlank
      const guardianHint = buildBaziUnsetGuardianBuddhaHint(divinationData)
      if (guardianHint) prompt += '\n\n' + guardianHint
    }
    if (gameType === 'qimen') {
      prompt += '\n\n' + buildQimenProgramPatternHint(divinationData)
    }
    if (gameType === 'liuyao') {
      prompt += '\n\n' + buildLiuyaoProgramPatternHint(divinationData)
    }
    if (gameType === 'bazi') {
      prompt += '\n\n' + buildBaziProgramPatternHint(divinationData)
    }
    const preferenceHints = buildGamePreferencePromptHints(gameType, userInfo, divinationData)
    if (preferenceHints) {
      prompt += '\n\n' + preferenceHints
    }
    if (['liuyao', 'qimen', 'bazi', 'zhougong', 'palmistry'].includes(gameType)) {
      prompt += buildGameReadingBoundarySuffix(gameType)
    }
  }
  
  // 添加占卜数据（八字剥离空壳本命佛/空性格数组，含嵌套 chartData）
  prompt += '\n\n占卜数据：\n';
  const promptDivinationData =
    gameType === 'bazi' ? omitBlankBaziDecorFields(divinationData) : divinationData
  if (typeof promptDivinationData === 'object' && promptDivinationData !== null) {
    prompt += JSON.stringify(promptDivinationData, null, 2);
  } else {
    prompt += String(promptDivinationData);
  }
  
  // 添加用户信息（如果有）
  if (userInfo) {
    prompt += '\n\n用户信息：\n';
    if (typeof userInfo === 'object') {
      prompt += JSON.stringify(userInfo, null, 2);
    } else {
      prompt += String(userInfo);
    }
  }
  
  prompt += '\n\n请根据以上信息进行详细的占卜分析：';
  
  // 加强明确的中文要求 - 适用于所有游戏类型
  prompt += '\n\n**严格语言要求**：\n- 回复内容必须100%使用简体中文\n- 严禁使用英文、俄文、日文或任何其他语言\n- 所有术语、解释、建议、标点符号都必须是中文\n- 如遇到专业术语，必须使用中文表达或中文音译';
  
  // 添加通用Markdown格式要求（仅在没有特定游戏类型时添加）
  if (!gameType) {
    prompt += '\n\n**格式要求**：\n- 必须使用Markdown格式输出\n- 使用合适的标题层级（##、###、####）\n- 仅在关键结论和核心要点处谨慎使用**粗体**标记，避免过度使用\n- 使用项目符号和编号列表组织内容\n- 语言要体现你的风格特色，分析要深入透彻，建议要实用可行';
  }
  
  return prompt;
}

/**
 * 根据配置构建游戏专用提示词
 * @param config 游戏提示词配置
 * @param gameType 游戏类型
 * @returns 构建好的提示词
 */
function buildGamePromptFromConfig(config: GamePromptConfig): string {
  let prompt = config.baseRole;
  prompt += `\n\n${config.analysisStyle}`;
  return prompt;
}

/**
 * 根据游戏类型获取特定的提示词
 * @param master 大师对象
 * @param gameType 游戏类型
 * @param userInfo 用户信息，用于判断是否有问事
 * @returns 游戏特定的提示词，如果没有则返回null
 */
function getGameSpecificPrompt(master: Master, gameType: string, userInfo?: UserInfo): string | null {
  const extendedMaster = master as ExtendedMaster;
  
  // 检查是否支持该游戏类型
  if (!isGameTypeSupported(gameType)) {
    return null;
  }
  
  // 检查是否有问事内容（仅对八字有效）
  const hasSpecialContext = Boolean(
    gameType === 'bazi' &&
      userInfo &&
      typeof userInfo === 'object' &&
      readSubstantialChartString(userInfo.question),
  );
  
  // 获取基础的业务提示词
  let basePrompt = getGamePrompt(gameType, master, hasSpecialContext);
  
  if (!basePrompt) {
    return null;
  }
  
  // 如果大师配置了游戏专用的个性化提示词，则与业务模板结合
  if (extendedMaster.gamePrompts && extendedMaster.gamePrompts[gameType]) {
    const personalizedPrompt = buildGamePromptFromConfig(extendedMaster.gamePrompts[gameType]);
    // 将个性化信息插入到基础提示词之前
    basePrompt = basePrompt.replace(
      `你是${master.name}`,
      personalizedPrompt + '\n\n你是' + master.name
    );
  }
  
  return basePrompt;
}





/**
 * 检查后端服务器健康状态
 * @param serverUrl 服务器URL
 * @returns Promise<boolean> 服务器是否可用
 */
async function checkServerHealth(serverUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${serverUrl.replace(/\/$/, '')}/api/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(5000) // 5秒超时
    });
    
    if (!response.ok) {
      return false;
    }
    
    const data = await response.json();
    return data.status === 'ok';
  } catch (error) {
    console.warn('服务器健康检查失败:', error);
    return false;
  }
}

/**
 * 通过后端服务器进行标准分析（非流式）
 * @param serverUrl 服务器URL
 * @param prompt 分析提示词
 * @returns Promise<string> 完整的分析结果
 */
async function getServerStandardAnalysis(
  serverUrl: string,
  prompt: string,
  options: {
    maxOutputTokens?: number
    responseFormat?: 'json_object'
    thinking?: 'disabled'
  } = {},
): Promise<string> {
  const response = await fetch(`${serverUrl.replace(/\/$/, '')}${DEEPSEEK_SERVER_ROUTES.generate}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt,
      temperature: 0.7,
      topP: 1,
      maxTokens: options.maxOutputTokens ?? 4096,
      responseFormat: options.responseFormat,
      thinking: options.thinking,
    })
  });

  if (!response.ok) {
    throw new Error(`服务器标准API调用失败: HTTP ${response.status}`);
  }

  const providerHeader = response.headers.get('X-AI-Provider');
  if (providerHeader && providerHeader !== 'deepseek') {
    throw new Error(`服务器返回的 AI 提供商不是 DeepSeek：${providerHeader}`);
  }

  const data = await response.json();
  
  if (data.provider !== 'deepseek') {
    throw new Error('服务器返回的 AI 提供商不是 DeepSeek');
  }

  if (typeof data.content !== 'string') {
    throw new Error('服务器未返回有效数据');
  }

  return requireSubstantialAnalysisText(data.content, '服务器返回的分析结果为空');
}

export async function getTextAnalysis(prompt: string): Promise<string> {
  const { serverUrl } = useAppStore.getState().settings;

  if (!serverUrl || !serverUrl.trim()) {
    throw new Error('服务器地址未配置');
  }

  return getServerStandardAnalysis(serverUrl, prompt);
}

export async function getStructuredTextAnalysis(prompt: string): Promise<string> {
  const { serverUrl } = useAppStore.getState().settings;

  if (!serverUrl || !serverUrl.trim()) {
    throw new Error('服务器地址未配置');
  }

  return getServerStandardAnalysis(serverUrl, prompt, {
    maxOutputTokens: 8192,
    responseFormat: 'json_object',
    thinking: 'disabled',
  });
}

/**
 * 统一的服务器分析函数，根据设置选择流式或非流式
 * @param serverUrl 服务器URL
 * @param prompt 分析提示词
 * @param enableStreaming 是否启用流式响应
 * @param onUpdate 流式更新回调函数（仅流式模式使用）
 * @returns Promise<string> 完整的分析结果
 */
async function getServerAnalysis(
  serverUrl: string,
  prompt: string,
  enableStreaming: boolean,
  onUpdate?: (text: string) => void
): Promise<string> {
  if (enableStreaming) {
    // 使用流式API
    return await getServerStreamAnalysis(serverUrl, prompt, onUpdate);
  } else {
    // 使用标准API
    const result = await getServerStandardAnalysis(serverUrl, prompt);
    
    // 如果有更新回调，模拟流式显示效果
    if (onUpdate && result) {
      const words = result.split('');
      const chunkSize = 3; // 每次显示3个字符
      const delay = 30; // 30ms延迟，模拟打字效果
      
      let currentText = '';
      
      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join('');
        currentText += chunk;
        onUpdate(currentText);
        
        // 添加延迟以模拟流式效果
        if (i + chunkSize < words.length) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      // 确保最终显示完整文本
      onUpdate(result);
    }
    
    return result;
  }
}

/**
 * 通过后端服务器进行流式分析
 * @param serverUrl 服务器URL
 * @param prompt 分析提示词
 * @param onUpdate 流式更新回调函数
 * @returns Promise<string> 完整的分析结果
 */
async function getServerStreamAnalysis(
  serverUrl: string,
  prompt: string,
  onUpdate?: (text: string) => void
): Promise<string> {
  const response = await fetch(`${serverUrl.replace(/\/$/, '')}${DEEPSEEK_SERVER_ROUTES.stream}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt: prompt,
      maxTokens: 4096
    })
  });

  if (!response.ok) {
    throw new Error(`服务器流式API调用失败: HTTP ${response.status}`);
  }

  const providerHeader = response.headers.get('X-AI-Provider');
  if (providerHeader && providerHeader !== 'deepseek') {
    throw new Error(`服务器返回的 AI 提供商不是 DeepSeek：${providerHeader}`);
  }

  // 设置响应编码为UTF-8，避免乱码
  if (!response.body) {
    throw new Error('无法获取响应流');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let accumulatedText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;
      
      const chunkStr = decoder.decode(value, { stream: true });
      const lines = chunkStr.split('\n');
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        // 解析SSE格式的数据
        if (trimmedLine.startsWith('data: ')) {
          const jsonStr = trimmedLine.slice(6); // 移除 'data: ' 前缀
          
          if (jsonStr === '[DONE]') {
            break;
          }
          
          try {
            const data = JSON.parse(jsonStr);
            
            // 检查是否是完成信号
            if (data.done === true) {
              console.log('后端流式响应完成');
              break;
            }
            
            // 检查是否有错误
            if (data.error) {
              throw new Error(`后端服务器错误: ${data.error}`);
            }
            
            // 处理增量内容
            if (data.content && typeof data.content === 'string') {
              accumulatedText += data.content; // 累积增量内容
              
              if (onUpdate) {
                onUpdate(accumulatedText);
              }
              
              // 移除冗余日志：后端流式数据接收
            }
            
          } catch (parseError) {
            // 忽略JSON解析错误，继续处理下一行
            console.warn('JSON解析失败:', parseError);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
  
  return requireSubstantialAnalysisText(accumulatedText, '后端服务器未返回有效数据');
}

/**
 * 获取AI流式分析结果（支持后端服务器和降级处理）
 * @param divinationData 占卜数据
 * @param master 选中的大师
 * @param gameType 游戏类型（如：liuyao, qimen, palmistry）
 * @param userInfo 用户信息（可选）
 * @param onUpdate 流式更新回调函数
 * @returns Promise<string> 完整的AI分析结果
 * @throws 当API调用失败或配置错误时抛出异常
 */
export async function getAIAnalysisStream(
  divinationData: unknown,
  master: Master,
  gameType?: string,
  userInfo?: UserInfo,
  onUpdate?: (text: string) => void
): Promise<string> {
  try {
    // 1. 获取设置
    const state = useAppStore.getState();
    const { apiKey, serverUrl } = state.settings;
    const enableStreaming = ENABLE_STREAMING; // 使用代码中的开关
    
    // 2. 验证大师对象
    if (!isValidMaster(master)) {
      throw new Error('大师配置无效');
    }
    
    // 3. 构建提示词
    const prompt = buildPrompt(master, divinationData, gameType, userInfo);
    console.log('构建的提示词:', prompt);
    
    // 4. 如果配置了服务器URL，优先使用后端服务器
    if (serverUrl && serverUrl.trim()) {
      
      try {
        // 检查服务器健康状态
        const isServerHealthy = await checkServerHealth(serverUrl);
        
        if (isServerHealthy) {
          console.log(`使用${enableStreaming ? '流式' : '标准'}后端服务器API...`);
          return await getServerAnalysis(serverUrl, prompt, enableStreaming, onUpdate);
        } else {
          console.warn('后端服务器健康检查失败，降级到直接API调用');
        }
      } catch (serverError) {
        console.warn('后端服务器调用失败，降级到直接API调用:', serverError);
      }
    }
    
    // 5. 降级到直接API调用
    console.log('使用直接API调用...');

    // 验证API密钥（只有在没有可用服务器时才强制要求）
    if (!hasValidApiKey(apiKey)) {
      if (serverUrl && serverUrl.trim()) {
        throw new Error('后端服务器不可用，且未配置有效的API密钥。请检查服务器状态或配置API密钥。');
      } else {
        throw new Error('请先在设置中配置有效的API密钥');
      }
    }

    // 直接使用标准API，并模拟流式效果
    const result = await getAIAnalysis(divinationData, master, gameType, userInfo);

    if (onUpdate && result) {
      const words = result.split('');
      let currentText = '';

      for (let i = 0; i < words.length; i++) {
        currentText += words[i];
        onUpdate(currentText);

        if (i % 3 === 0) {
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
    }

    return result;
    
  } catch (error) {
    console.error('AI分析失败:', error);
    
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('未知错误发生');
    }
  }
}

/**
 * 获取AI分析结果（非流式，保持向后兼容）
 * @param divinationData 占卜数据
 * @param master 选中的大师
 * @param gameType 游戏类型（如：liuyao, qimen, palmistry）
 * @param userInfo 用户信息（可选）
 * @returns Promise<string> AI分析结果
 * @throws 当API调用失败或配置错误时抛出异常
 */
export async function getAIAnalysis(
  divinationData: unknown,
  master: Master,
  gameType?: string,
  userInfo?: UserInfo
): Promise<string> {
  try {
    // 1. 获取设置
    const state = useAppStore.getState();
    const { apiKey, serverUrl } = state.settings;
    // 2. 如果配置了服务器URL，优先使用后端服务器
    if (serverUrl && serverUrl.trim()) {
      
      try {
        // 检查服务器健康状态
        const isServerHealthy = await checkServerHealth(serverUrl);
        
        if (isServerHealthy) {
          console.log('后端服务器健康检查通过，使用服务器API...');
          // 构建提示词
          const prompt = buildPrompt(master, divinationData, gameType, userInfo);
          // 对于非流式分析，强制使用标准API
          return await getServerAnalysis(serverUrl, prompt, false);
        } else {
          console.warn('后端服务器健康检查失败，降级到直接API调用');
        }
      } catch (serverError) {
        console.warn('后端服务器调用失败，降级到直接API调用:', serverError);
      }
    }
    
    // 3. 验证API密钥（只有在没有可用服务器时才强制要求）
    const effectiveApiKey = getActiveApiKey(apiKey);
    if (!hasValidApiKey(apiKey)) {
      if (serverUrl && serverUrl.trim()) {
        throw new Error('后端服务器不可用，且未配置有效的API密钥。请检查服务器状态或配置API密钥。');
      } else {
        throw new Error('请先在设置中配置有效的API密钥');
      }
    }
    
    // 4. 验证大师对象
    if (!isValidMaster(master)) {
      throw new Error('大师配置无效');
    }
    
    // 5. 构建提示词
    const prompt = buildPrompt(master, divinationData, gameType, userInfo);
    console.log('构建的提示词:', prompt);

    // 6. 根据 provider 构建API请求
    const { provider, baseURL, model } = state.settings;
    const apiUrl = buildChatApiUrl(provider || 'ark', baseURL || '');
    const modelName = getModelName(provider || 'ark', model || '');
    const requestBody: Record<string, unknown> = {
      model: modelName || undefined,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: DEEPSEEK_CONFIG.GENERATION_CONFIG.temperature,
      top_p: DEEPSEEK_CONFIG.GENERATION_CONFIG.topP,
      max_tokens: DEEPSEEK_CONFIG.GENERATION_CONFIG.maxOutputTokens
    };

    // OpenAI 兼容接口不需要 top_p 设为 0
    if (!modelName) {
      delete requestBody.model;
    }

    const providerLabel = provider === 'openai' ? 'OpenAI 兼容' : 'DeepSeek';
    console.log(`正在调用${providerLabel}大模型 API...`);

    // 7. 调用 API
    const response = await axios.post<ArkResponse>(apiUrl, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveApiKey}`
      },
      timeout: DEEPSEEK_CONFIG.REQUEST_CONFIG.TIMEOUT
    });

    // 8. 解析响应
    const data = response.data;
    const analysisText = data.choices?.[0]?.message?.content;

    const substantial = requireSubstantialAnalysisText(analysisText, 'API返回的分析结果为空');

    console.log('AI分析成功完成');
    return substantial;
    
  } catch (error) {
    console.error('AI分析失败:', error);
    
    // 处理不同类型的错误
    if (axios.isAxiosError(error)) {
      // 处理HTTP错误
      if (error.response) {
        const status = error.response.status;
        const errorData = error.response.data as ArkErrorResponse;

        switch (status) {
          case 400:
            throw new Error(`API请求错误: ${errorData.error?.message || '请求参数有误'}`);
          case 401:
            throw new Error('API密钥无效，请检查设置中的API密钥');
          case 403:
            throw new Error('API访问被拒绝，请检查API密钥权限');
          case 429:
            throw new Error('API调用频率超限，请稍后再试');
          case 500:
            throw new Error('API服务内部错误，请稍后再试');
          default:
            throw new Error(`API调用失败 (HTTP ${status}): ${errorData.error?.message || '未知错误'}`);
        }
      } else if (error.request) {
        throw new Error('网络连接失败，请检查网络连接后重试');
      }
    }
    
    // 处理超时错误
    if (error instanceof Error && 'code' in error && error.code === 'ECONNABORTED') {
      throw new Error('API调用超时，请检查网络连接后重试');
    }
    
    // 重新抛出其他错误
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('未知错误发生');
    }
  }
}


/**
 * 获取手相分析结果
 * @param imageBase64 图像的base64编码数据（不含data:image/...前缀）
 * @param mimeType 图像MIME类型（如 'image/jpeg'）
 * @param master 选中的大师
 * @param userInfo 用户信息（可选）
 * @returns Promise<string> AI分析结果
 * @throws 当API调用失败或配置错误时抛出异常
 */
export async function getPalmistryAnalysis(
  imageBase64: string,
  mimeType: string,
  master: Master,
  userInfo?: UserInfo
): Promise<string> {
  try {
    // 1. 获取API密钥（优先使用配置中的密钥）
    const state = useAppStore.getState();
    const apiKey = getActiveApiKey(state.settings.apiKey);
    const { provider, baseURL, model } = state.settings;
    
    if (!hasValidApiKey(state.settings.apiKey)) {
      const label = provider === 'openai' ? 'OpenAI 兼容' : 'DeepSeek';
      throw new Error(`请先在配置文件或设置中配置有效的${label} API密钥`);
    }
    
    // 2. 验证大师对象
    if (!isValidMaster(master)) {
      throw new Error('大师配置无效');
    }
    
    // 3. 验证图像数据
    if (!imageBase64 || imageBase64.trim() === '') {
      throw new Error('图像数据不能为空');
    }
    
    if (!mimeType || !isSupportedImageType(mimeType)) {
      throw new Error(`无效的图像格式，请使用 ${DEEPSEEK_CONFIG.FILE_CONFIG.SUPPORTED_IMAGE_TYPES.join(', ')} 格式`);
    }
    
    // 4. 构建提示词 - 使用统一的提示词构建系统
    const prompt = buildPrompt(master, {
      message: "请分析这张手相图片", 
      imageType: "palmistry"
    }, 'palmistry', userInfo);
    console.log('构建的手相分析提示词:', prompt);
    
    // 5. 根据 provider 构建API请求
    const apiUrl = buildChatApiUrl(provider || 'ark', baseURL || '');
    const modelName = getModelName(provider || 'ark', model || '');
    const requestBody: Record<string, unknown> = {
      model: modelName || undefined,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: prompt
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`
              }
            }
          ]
        }
      ],
      temperature: DEEPSEEK_CONFIG.GENERATION_CONFIG.temperature,
      top_p: DEEPSEEK_CONFIG.GENERATION_CONFIG.topP,
      max_tokens: DEEPSEEK_CONFIG.GENERATION_CONFIG.maxOutputTokens
    };

    if (!modelName) {
      delete requestBody.model;
    }

    const providerLabel = provider === 'openai' ? 'OpenAI 兼容' : 'DeepSeek';
    console.log(`正在调用${providerLabel}视觉 API进行手相分析...`);

    // 6. 调用 API
    const response = await axios.post<ArkResponse>(apiUrl, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      timeout: DEEPSEEK_CONFIG.REQUEST_CONFIG.VISION_TIMEOUT
    });

    // 7. 解析响应
    const data = response.data;
    const analysisText = data.choices?.[0]?.message?.content;

    const substantial = requireSubstantialAnalysisText(analysisText, 'API返回的分析结果为空');

    console.log('手相分析成功完成');
    return substantial;
    
  } catch (error) {
    console.error('手相分析失败:', error);
    
    // 处理不同类型的错误
    if (axios.isAxiosError(error)) {
      // 处理HTTP错误
      if (error.response) {
        const status = error.response.status;
        const errorData = error.response.data as ArkErrorResponse;
        const providerLabel = 'OpenAI 兼容';

        switch (status) {
          case 400:
            throw new Error(`API请求错误: ${errorData.error?.message || '请求参数有误，请检查图片格式和大小'}`);
          case 401:
            throw new Error(`API密钥无效，请检查设置中的${providerLabel} API密钥`);
          case 403:
            throw new Error(`API访问被拒绝，请检查API密钥权限或是否启用了视觉模型`);
          case 413:
            throw new Error('图片文件过大，请选择较小的图片文件');
          case 429:
            throw new Error('API调用频率超限，请稍后再试');
          case 500:
            throw new Error('服务内部错误，请稍后再试');
          default:
            throw new Error(`API调用失败 (HTTP ${status}): ${errorData.error?.message || '未知错误'}`);
        }
      } else if (error.request) {
        throw new Error('网络连接失败，请检查网络连接后重试');
      }
    }
    
    // 处理超时错误
    if (error instanceof Error && 'code' in error && error.code === 'ECONNABORTED') {
      throw new Error('图像分析超时，请稍后重试或选择较小的图片');
    }
    
    // 重新抛出其他错误
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('未知错误发生');
    }
  }
}

/**
 * 通过后端服务器进行流式手相分析
 * @param serverUrl 服务器URL
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param prompt 分析提示词
 * @param onUpdate 流式更新回调函数
 * @returns Promise<string> 完整的分析结果
 */
async function getServerVisionStreamAnalysis(
  serverUrl: string,
  imageBase64: string,
  mimeType: string,
  prompt: string,
  onUpdate?: (text: string) => void
): Promise<string> {
  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt
          },
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64
            }
          }
        ]
      }
    ]
  };

  const response = await fetch(`${serverUrl.replace(/\/$/, '')}${DEEPSEEK_SERVER_ROUTES.visionStream}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error(`服务器视觉流式API调用失败: HTTP ${response.status}`);
  }

  if (!response.body) {
    throw new Error('无法获取响应流');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let accumulatedText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;
      
      const chunkStr = decoder.decode(value, { stream: true });
      const lines = chunkStr.split('\n');
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        // 解析SSE格式的数据
        if (trimmedLine.startsWith('data: ')) {
          const jsonStr = trimmedLine.slice(6); // 移除 'data: ' 前缀
          
          if (jsonStr === '[DONE]') {
            break;
          }
          
          try {
            const data = JSON.parse(jsonStr);
            
            // 检查是否是完成信号
            if (data.finishReason || data.status === 'completed') {
              break;
            }
            
            // 检查是否有错误
            if (data.error) {
              throw new Error(`后端服务器错误: ${data.error}`);
            }
            
            // 处理增量文本内容
            if (data.text && typeof data.text === 'string') {
              accumulatedText += data.text;
              
              if (onUpdate) {
                onUpdate(accumulatedText);
              }
              
              // 移除冗余日志：后端视觉流式数据接收
            }
            
            // 处理最终文本内容
            if (data.finalText && typeof data.finalText === 'string') {
              if (data.finalText && !accumulatedText.includes(data.finalText)) {
                accumulatedText += data.finalText;
              }
              
              if (onUpdate) {
                onUpdate(accumulatedText);
              }
              
              // 移除冗余日志：后端视觉分析最终增量
            }
            
          } catch (parseError) {
            // 忽略JSON解析错误，继续处理下一行
            console.warn('JSON解析失败:', parseError);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
  
  return requireSubstantialAnalysisText(accumulatedText, '后端服务器未返回有效的手相分析数据');
}

/**
 * 通过后端服务器进行标准视觉分析（非流式）
 * @param serverUrl 服务器URL
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param prompt 分析提示词
 * @returns Promise<string> 完整的分析结果
 */
async function getServerVisionStandardAnalysis(
  serverUrl: string,
  imageBase64: string,
  mimeType: string,
  prompt: string
): Promise<string> {
  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt
          },
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.7,
      topK: 32,
      topP: 1,
      maxOutputTokens: 4096,
    }
  };

  const response = await fetch(`${serverUrl.replace(/\/$/, '')}${DEEPSEEK_SERVER_ROUTES.vision}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error(`服务器视觉标准API调用失败: HTTP ${response.status}`);
  }

  const data = await response.json();
  
  if (!data.candidates || data.candidates.length === 0) {
    throw new Error('服务器未返回有效的视觉分析数据');
  }
  
  const candidate = data.candidates[0];
  if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
    throw new Error('服务器返回数据格式错误');
  }
  
  const analysisText = candidate.content.parts[0].text;
  
  return requireSubstantialAnalysisText(analysisText, '服务器返回的视觉分析结果为空');
}

/**
 * 统一的服务器视觉分析函数，根据设置选择流式或非流式
 * @param serverUrl 服务器URL
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param prompt 分析提示词
 * @param enableStreaming 是否启用流式响应
 * @param onUpdate 流式更新回调函数（仅流式模式使用）
 * @returns Promise<string> 完整的分析结果
 */
async function getServerVisionAnalysis(
  serverUrl: string,
  imageBase64: string,
  mimeType: string,
  prompt: string,
  enableStreaming: boolean,
  onUpdate?: (text: string) => void
): Promise<string> {
  if (enableStreaming) {
    // 使用流式API
    return await getServerVisionStreamAnalysis(serverUrl, imageBase64, mimeType, prompt, onUpdate);
  } else {
    // 使用标准API
    const result = await getServerVisionStandardAnalysis(serverUrl, imageBase64, mimeType, prompt);
    
    // 如果有更新回调，模拟流式显示效果
    if (onUpdate && result) {
      const words = result.split('');
      const chunkSize = 3; // 每次显示3个字符
      const delay = 30; // 30ms延迟，模拟打字效果
      
      let currentText = '';
      
      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join('');
        currentText += chunk;
        onUpdate(currentText);
        
        // 添加延迟以模拟流式效果
        if (i + chunkSize < words.length) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      // 确保最终显示完整文本
      onUpdate(result);
    }
    
    return result;
  }
}

/**
 * 手相分析流式处理 - 支持后端服务器和降级处理
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param master 选择的大师
 * @param onUpdate 流式更新回调函数
 * @param userInfo 用户信息（可选）
 * @returns Promise<string> 完整的分析结果
 */
export async function getPalmistryAnalysisStream(
  imageBase64: string,
  mimeType: string,
  master: Master,
  onUpdate?: (text: string) => void,
  userInfo?: UserInfo
): Promise<string> {
  try {
    console.log('开始手相分析...');
    
    // 1. 获取设置
    const state = useAppStore.getState();
    const { apiKey, serverUrl } = state.settings;
    const enableStreaming = ENABLE_STREAMING; // 使用代码中的开关
    
    // 2. 构建提示词
    const prompt = buildPrompt(master, {
      message: "请分析这张手相图片", 
      imageType: "palmistry"
    }, 'palmistry', userInfo);
    
    // 3. 如果配置了服务器URL，优先使用后端服务器
    if (serverUrl && serverUrl.trim()) {
      
      try {
        // 检查服务器健康状态
        const isServerHealthy = await checkServerHealth(serverUrl);
        
        if (isServerHealthy) {
          console.log(`后端服务器健康检查通过，使用服务器视觉${enableStreaming ? '流式' : '标准'}API...`);
          return await getServerVisionAnalysis(serverUrl, imageBase64, mimeType, prompt, enableStreaming, onUpdate);
        } else {
          console.warn('后端服务器健康检查失败，降级到直接API调用');
        }
      } catch (serverError) {
        console.warn('后端服务器手相分析调用失败，降级到直接API调用:', serverError);
      }
    }
    
    // 4. 降级到直接API调用
    console.log('使用直接手相分析API...');
    
    // 检查API密钥（只有在没有可用服务器时才强制要求）
    if (!hasValidApiKey(apiKey)) {
      if (serverUrl && serverUrl.trim()) {
        throw new Error('后端服务器不可用，且未配置有效的API密钥。请检查服务器状态或配置API密钥。');
      } else {
        throw new Error('请先在设置中配置有效的API密钥以进行手相分析');
      }
    }
    
    // 使用普通的手相分析API
    const fullAnalysis = await getPalmistryAnalysis(imageBase64, mimeType, master, userInfo);
    
    // 如果有更新回调，模拟流式显示效果
    if (onUpdate && fullAnalysis) {
      const words = fullAnalysis.split('');
      const chunkSize = 3; // 每次显示3个字符
      const delay = 30; // 30ms延迟，模拟打字效果
      
      let currentText = '';
      
      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join('');
        currentText += chunk;
        onUpdate(currentText);
        
        // 添加延迟以模拟流式效果
        if (i + chunkSize < words.length) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      // 确保最终显示完整文本
      onUpdate(fullAnalysis);
    }
    
    return fullAnalysis;
    
  } catch (error) {
    console.error('手相分析失败:', error);
    
    // 重新抛出错误，让调用者处理
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('手相分析失败，请重试');
    }
  }
}

/**
 * 验证 API Key的有效性（支持当前配置的 provider）
 * @param apiKey 要验证的API Key
 * @returns Promise<boolean> 验证结果
 * @throws 当验证失败时抛出具体错误信息
 */
export async function validateArkApiKey(apiKey: string): Promise<boolean> {
  try {
    const state = useAppStore.getState();
    const { provider, baseURL } = state.settings;

    // 验证API Key格式
    const trimmedKey = apiKey.trim();
    if (!isValidApiKeyFormat(trimmedKey)) {
      throw new Error('API Key格式不正确');
    }

    // 根据 provider 选择验证方式
    const modelsUrl = buildModelsListUrl(provider || 'ark', baseURL || '');
    const response = await axios.get(modelsUrl, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${trimmedKey}`
      },
      timeout: DEEPSEEK_CONFIG.REQUEST_CONFIG.VALIDATION_TIMEOUT
    });

    if (response.status === 200) {
      console.log('API Key验证成功:', response.data);
      return true;
    }

    throw new Error('API响应异常');
  } catch (error) {
    console.error('API Key验证失败:', error);

    if (axios.isAxiosError(error)) {
      if (error.response) {
        const status = error.response.status;
        switch (status) {
          case 400:
            throw new Error('API Key无效或已被禁用');
          case 401:
            throw new Error('API Key无效，请检查API Key');
          case 403:
            throw new Error('API Key权限不足');
          case 429:
            throw new Error('API请求频率限制，请稍后再试');
          default:
            throw new Error(`验证失败: HTTP ${status}`);
        }
      } else if (error.request) {
        throw new Error('网络连接失败，请检查网络连接');
      }
    }

    // 处理超时错误
    if (error instanceof Error && 'code' in error && error.code === 'ECONNABORTED') {
      throw new Error('验证请求超时，请检查网络连接后重试');
    }

    // 重新抛出其他错误
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('验证失败，请检查网络连接');
    }
  }
}

/**
 * 将File对象转换为base64字符串
 * @param file 图像文件
 * @returns Promise<{base64: string, mimeType: string}> base64数据和MIME类型
 */
export function convertImageToBase64(file: File): Promise<{base64: string, mimeType: string}> {
  return new Promise((resolve, reject) => {
    // 验证文件类型
    if (!isSupportedImageType(file.type)) {
      reject(new Error(`不支持的图片格式，请上传 ${DEEPSEEK_CONFIG.FILE_CONFIG.SUPPORTED_IMAGE_TYPES.join(', ')} 格式的图片`));
      return;
    }
    
    // 验证文件大小
    if (!isValidFileSize(file.size)) {
      reject(new Error(`图片文件大小不能超过 ${(DEEPSEEK_CONFIG.FILE_CONFIG.MAX_FILE_SIZE / 1024 / 1024).toFixed(0)}MB`));
      return;
    }
    
    const reader = new FileReader();
    
    reader.onload = () => {
      try {
        const result = reader.result as string;
        // 移除data:image/...;base64,前缀，只保留base64数据
        const base64Data = result.split(',')[1];
        
        if (!base64Data) {
          reject(new Error('图片格式转换失败'));
          return;
        }
        
        resolve({
          base64: base64Data,
          mimeType: file.type
        });
      } catch {
        reject(new Error('图片读取失败'));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('图片读取失败'));
    };
    
    // 读取文件为data URL
    reader.readAsDataURL(file);
  });
}

/**
 * 图像生成响应接口
 */
interface ImageGenerationResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text?: string;
        inline_data?: {
          mime_type: string;
          data: string;
        };
        inlineData?: {  // 添加驼峰命名支持
          mimeType: string;
          data: string;
        };
      }>;
    };
  }>;
}

/**
 * 服务器图像生成标准分析
 * @param serverUrl 服务器URL
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param prompt 生成提示词
 * @returns Promise<string> 生成的图像Base64数据URL
 */
async function getServerImageGenerationStandard(
  serverUrl: string,
  imageBase64: string,
  mimeType: string,
  prompt: string
): Promise<string> {
  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 1024,
      response_modalities: ["TEXT", "IMAGE"]
    }
  };

  const response = await fetch(`${serverUrl.replace(/\/$/, '')}${DEEPSEEK_SERVER_ROUTES.imageGeneration}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
    throw new Error(errorData.error || '图像生成失败');
  }

  const data: ImageGenerationResponse = await response.json();
  
  if (!data.candidates || data.candidates.length === 0) {
    throw new Error('服务器未返回有效的图像生成数据');
  }
  
  const candidate = data.candidates[0];
  
  if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
    throw new Error('服务器返回数据格式错误');
  }
  
  // 查找包含图像数据的部分
  const imagePart = candidate.content.parts.find(part => part.inline_data || part.inlineData);
  if (!imagePart || (!imagePart.inline_data && !imagePart.inlineData)) {
    throw new Error('未能生成图像，请重试');
  }
  
  // 支持两种格式的图像数据
  let imageMimeType: string;
  let imageDataBase64: string;
  
  if (imagePart.inline_data) {
    imageMimeType = imagePart.inline_data.mime_type;
    imageDataBase64 = imagePart.inline_data.data;
  } else if (imagePart.inlineData) {
    imageMimeType = imagePart.inlineData.mimeType;
    imageDataBase64 = imagePart.inlineData.data;
  } else {
    throw new Error('未能解析图像数据格式');
  }
  
  // 构建完整的数据URL
  const generatedImageUrl = `data:${imageMimeType};base64,${imageDataBase64}`;
  
  return generatedImageUrl;
}

/**
 * 图像生成处理 - 支持后端服务器和降级处理
 * @param imageBase64 Base64编码的图像数据
 * @param mimeType 图像MIME类型
 * @param prompt 生成提示词
 * @returns Promise<string> 生成的图像Base64数据URL
 */
export async function getImageGeneration(
  imageBase64: string,
  mimeType: string,
  prompt: string
): Promise<string> {
  try {
    console.log('开始图像生成...');
    
    // 1. 获取设置
    const state = useAppStore.getState();
    const { serverUrl } = state.settings;
    
    // 2. 如果配置了服务器URL，优先使用后端服务器
    if (serverUrl && serverUrl.trim()) {
      
      try {
        // 检查服务器健康状态
        const isServerHealthy = await checkServerHealth(serverUrl);
        
        if (isServerHealthy) {
          console.log('后端服务器健康检查通过，使用服务器图像生成API...');
          return await getServerImageGenerationStandard(serverUrl, imageBase64, mimeType, prompt);
        } else {
          console.warn('后端服务器健康检查失败，降级到直接API调用');
        }
      } catch (serverError) {
        console.warn('后端服务器图像生成调用失败，降级到直接API调用:', serverError);
      }
    }
    
    // 3. 降级到直接 API 调用（默认 DeepSeek 官方接口）
    console.log('图像生成需要后端服务器支持');
    
    // 检查API密钥和服务器状态
    if (!serverUrl || !serverUrl.trim()) {
      throw new Error('图像生成功能需要配置后端服务器地址。请在设置中配置服务器URL。');
    } else {
      throw new Error('后端服务器不可用，图像生成功能暂时无法使用。请检查服务器状态。');
    }
    
  } catch (error) {
    console.error('图像生成失败:', error);
    
    // 重新抛出错误，让调用者处理
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error('图像生成失败，请重试');
    }
  }
} 
