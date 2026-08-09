import { calculateQiMenGanZhi, determineEscapeType } from './timeBase';
import {
  getBureauNumber,
  getDutyChiefByDayGanZhi,
  getDutyDoorByDayGanZhi,
  getXunShou,
} from './bureau';
import { composePalaceContents } from './palaceFly';
import { readQimenUsefulGod, suggestUsefulGodPalace, type UsefulGodPalaceHint } from './usefulGod';
import { readGanZhiParts, readSubstantialChartString } from '../shared/chartString';

// 基础常数定义
export const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export const NINE_STARS = [
  '天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'
] as const;

export const EIGHT_DOORS = [
  '休门', '死门', '伤门', '杜门', '中门', '开门', '惊门', '生门', '景门'
] as const;

export const EIGHT_DEITIES = [
  '值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'
] as const;

// 九宫位置定义（洛书排列）
export const NINE_PALACES = [
  { position: 4, name: '四宫（巽）', direction: '东南' },
  { position: 9, name: '九宫（离）', direction: '南' },
  { position: 2, name: '二宫（坤）', direction: '西南' },
  { position: 3, name: '三宫（震）', direction: '东' },
  { position: 5, name: '五宫（中）', direction: '中央' },
  { position: 7, name: '七宫（兑）', direction: '西' },
  { position: 8, name: '八宫（艮）', direction: '东北' },
  { position: 1, name: '一宫（坎）', direction: '北' },
  { position: 6, name: '六宫（乾）', direction: '西北' }
] as const;

// 节气定义保留给页面展示参考；遁甲阴阳与干支已改走 timeBase（lunar-javascript）
export const SOLAR_TERMS = [
  { name: '立春', date: '2024-02-04' },
  { name: '惊蛰', date: '2024-03-05' },
  { name: '清明', date: '2024-04-04' },
  { name: '立夏', date: '2024-05-05' },
  { name: '芒种', date: '2024-06-05' },
  { name: '小暑', date: '2024-07-06' },
  { name: '立秋', date: '2024-08-07' },
  { name: '白露', date: '2024-09-07' },
  { name: '寒露', date: '2024-10-08' },
  { name: '立冬', date: '2024-11-07' },
  { name: '大雪', date: '2024-12-06' },
  { name: '小寒', date: '2025-01-05' }
] as const;

/**
 * 单个宫位的数据结构
 */
export interface PalaceData {
  position: number;        // 宫位号码（1-9）
  name: string;           // 宫位名称
  direction: string;      // 方位
  earthStem: string;      // 地盘天干
  heavenStem: string;     // 天盘天干
  star: string;           // 九星
  door: string;           // 八门
  deity: string;          // 八神
  isCenter: boolean;      // 是否为中宫
}

/**
 * 奇门遁甲盘数据结构
 */
export interface QiMenChartData {
  id: string;
  timestamp: number;
  dateTime: Date;
  
  // 时间信息
  year: string;           // 年干支
  month: string;          // 月干支
  day: string;            // 日干支
  hour: string;           // 时干支
  
  // 排盘信息
  escapeType: 'yang' | 'yin';  // 阳遁/阴遁
  bureauNumber: number;   // 局数（1-9）
  dutyChief: string;      // 值符
  dutyDoor: string;       // 值使
  xunShou?: string;       // 旬首
  zhiFuPalace?: number;   // 值符落宫
  zhiShiPalace?: number;  // 值使落宫
  usefulGod?: UsefulGodPalaceHint;
  
  // 九宫数据
  palaces: PalaceData[];
  
  // 分析要点
  keyPoints: string[];

  meta?: {
    pillarEngine: 'lunar-javascript'
    dayBoundary: 'late-zi-23'
    escapeRule: 'dongzhi-yang / xiazhi-yin'
    palaceEngine: 'zhuanpan-fly-v1'
  }
}

/**
 * 计算干支（与八字引擎同一政策：公历钟表时 + 晚子时换日）
 */
function calculateGanZhi(baseDate: Date): { year: string; month: string; day: string; hour: string } {
  return calculateQiMenGanZhi({
    year: baseDate.getFullYear(),
    month: baseDate.getMonth() + 1,
    day: baseDate.getDate(),
    hour: baseDate.getHours(),
    minute: baseDate.getMinutes(),
  })
}

/**
 * 计算局数：按最近“节”+ 旬首上中下元
 */
function calculateBureauNumber(date: Date, escapeType: 'yang' | 'yin', dayGanZhi: string): number {
  return getBureauNumber(date, escapeType, dayGanZhi)
}

/**
 * 值符值使：旬首定值符星与值使门名；落宫由飞宫模块计算
 */
function getDutyChiefAndDoor(day: string): { dutyChief: string; dutyDoor: string } {
  return {
    dutyChief: getDutyChiefByDayGanZhi(day),
    dutyDoor: getDutyDoorByDayGanZhi(day),
  }
}

/**
 * 生成九宫数据（转盘飞宫 v1）
 */
function generatePalaces(
  bureauNumber: number,
  escapeType: 'yang' | 'yin',
  dutyChief: string,
  dayGanZhi: string,
  hourGanZhi: string,
): { palaces: PalaceData[]; zhiFuPalace: number; zhiShiPalace: number; dutyDoor: string; xunShou: string } {
  const dayParts = readGanZhiParts(dayGanZhi)
  const hourParts = readGanZhiParts(hourGanZhi)
  if (!dayParts || !hourParts) {
    throw new Error(`Invalid day/hour ganZhi for qimen palaces: ${dayGanZhi}/${hourGanZhi}`)
  }
  const xunShou = getXunShou(dayParts.ganZhi)
  const composed = composePalaceContents({
    bureauNumber,
    escapeType,
    xunShou,
    hourStem: hourParts.stem,
    hourBranch: hourParts.branch,
    dutyChief,
  })

  const palaces: PalaceData[] = NINE_PALACES.map((palace) => ({
    position: palace.position,
    name: palace.name,
    direction: palace.direction,
    earthStem: composed.earth[palace.position] ?? '',
    heavenStem: composed.heaven[palace.position] ?? '',
    star: composed.stars[palace.position] ?? '',
    door: composed.doors[palace.position] ?? '',
    deity: composed.deities[palace.position] ?? '',
    isCenter: palace.position === 5,
  }))

  return {
    palaces,
    zhiFuPalace: composed.zhiFuPalace,
    zhiShiPalace: composed.zhiShiPalace,
    dutyDoor: composed.dutyDoor,
    xunShou,
  }
}

/**
 * 生成分析要点（空白值符/值使/旬首/中宫门星不写假要点）
 */
export function buildQimenKeyPoints(chartData: QiMenChartData): string[] {
  const points: string[] = []

  points.push(`当前为${chartData.escapeType === 'yang' ? '阳' : '阴'}遁${chartData.bureauNumber}局`)

  const dutyChief = readSubstantialChartString(chartData.dutyChief)
  const dutyDoor = readSubstantialChartString(chartData.dutyDoor)
  if (dutyChief && dutyDoor) {
    points.push(`值符为${dutyChief}，值使为${dutyDoor}`)
  } else if (dutyChief) {
    points.push(`值符为${dutyChief}`)
  } else if (dutyDoor) {
    points.push(`值使为${dutyDoor}`)
  }

  const xunShou = readSubstantialChartString(chartData.xunShou)
  if (xunShou) {
    points.push(`旬首${xunShou}`)
  }
  if (chartData.zhiFuPalace && chartData.zhiShiPalace) {
    points.push(`值符落${chartData.zhiFuPalace}宫，值使落${chartData.zhiShiPalace}宫`)
  }

  const usefulGod = readQimenUsefulGod(chartData.usefulGod)
  if (usefulGod) {
    points.push(
      `用神宫启发式：${usefulGod.relationHint}在${usefulGod.palacePosition}宫（${usefulGod.direction}）`,
    )
  }

  const centerPalace = chartData.palaces.find((palace) => palace.isCenter)
  if (centerPalace) {
    const star = readSubstantialChartString(centerPalace.star)
    const door = readSubstantialChartString(centerPalace.door)
    if (star && door) {
      points.push(`中宫${star}${door}，主事宜${door.includes('生') ? '生发' : '谨慎'}`)
    }
  }

  const goodDoors = ['开门', '休门', '生门']
  const goodPalaces = chartData.palaces.filter((palace) => {
    const door = readSubstantialChartString(palace.door)
    return Boolean(door && goodDoors.includes(door))
  })
  if (goodPalaces.length > 0) {
    points.push(
      `吉门位于：${goodPalaces
        .map((palace) => {
          const door = readSubstantialChartString(palace.door) ?? ''
          const direction = readSubstantialChartString(palace.direction) ?? palace.direction
          return `${direction}方${door}`
        })
        .join('、')}`,
    )
  }

  return points
}

/**
 * 生成奇门遁甲盘
 * @param dateTime 指定时间
 * @returns 奇门遁甲盘数据
 */
/**
 * 生成奇门遁甲盘
 * @param dateTime 指定时间
 * @param options.category 咨询类别，用于用神宫启发式
 */
export function generateQiMenChart(
  dateTime: Date = new Date(),
  options?: { category?: string },
): QiMenChartData {
  // 计算基础信息
  const ganZhi = calculateGanZhi(dateTime);
  const escapeType = determineEscapeType(dateTime);
  const bureauNumber = calculateBureauNumber(dateTime, escapeType, ganZhi.day);
  const { dutyChief } = getDutyChiefAndDoor(ganZhi.day);
  
  // 生成九宫数据（飞宫）
  const { palaces, zhiFuPalace, zhiShiPalace, dutyDoor, xunShou } = generatePalaces(
    bureauNumber,
    escapeType,
    dutyChief,
    ganZhi.day,
    ganZhi.hour,
  );

  const usefulGod =
    suggestUsefulGodPalace({
      category: options?.category,
      dutyDoor,
      palaces: palaces.map((palace) => ({
        position: palace.position,
        door: palace.door,
        direction: palace.direction,
      })),
    }) ?? undefined;
  
  // 构建完整数据
  const chartData: QiMenChartData = {
    id: `qimen-${Date.now()}`,
    timestamp: dateTime.getTime(),
    dateTime,
    year: ganZhi.year,
    month: ganZhi.month,
    day: ganZhi.day,
    hour: ganZhi.hour,
    escapeType,
    bureauNumber,
    dutyChief,
    dutyDoor,
    xunShou,
    zhiFuPalace,
    zhiShiPalace,
    ...(usefulGod ? { usefulGod } : {}),
    palaces,
    keyPoints: [],
    meta: {
      pillarEngine: 'lunar-javascript',
      dayBoundary: 'late-zi-23',
      escapeRule: 'dongzhi-yang / xiazhi-yin',
      palaceEngine: 'zhuanpan-fly-v1',
    },
  };
  
  // 生成分析要点
  chartData.keyPoints = buildQimenKeyPoints(chartData);
  
  return chartData;
}

/**
 * 格式化时间信息
 * @param chartData 盘数据
 * @returns 格式化的时间字符串
 */
export function formatDateTime(chartData: QiMenChartData): string {
  const date = chartData.dateTime;
  // 确保显示的是北京时间
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

/**
 * 获取宫位颜色
 * @param position 宫位号
 * @returns CSS颜色类名
 */
export function getPalaceColor(position: number): string {
  const colors = [
    'bg-blue-900/30',     // 1宫 坎水
    'bg-yellow-900/30',   // 2宫 坤土
    'bg-green-900/30',    // 3宫 震木
    'bg-green-800/30',    // 4宫 巽木
    'bg-orange-900/30',   // 5宫 中土
    'bg-gray-800/30',     // 6宫 乾金
    'bg-gray-700/30',     // 7宫 兑金
    'bg-brown-900/30',    // 8宫 艮土
    'bg-red-900/30'       // 9宫 离火
  ];
  
  return colors[position - 1] || 'bg-gray-800/30';
}

/**
 * 检查是否为吉门
 * @param door 门名
 * @returns 是否为吉门
 */
export function isGoodDoor(door: string): boolean {
  const goodDoors = ['开门', '休门', '生门'];
  return goodDoors.includes(door);
}

/**
 * 检查是否为吉星
 * @param star 星名
 * @returns 是否为吉星
 */
export function isGoodStar(star: string): boolean {
  const goodStars = ['天辅', '天心', '天任'];
  return goodStars.includes(star);
} 
