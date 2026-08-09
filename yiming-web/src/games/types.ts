/**
 * Games模块类型定义
 * 包含各种占卜游戏的特定数据结构
 */

import type { Game } from '../types';

/**
 * 游戏注册表接口
 */
export interface GameRegistry {
  [key: string]: Game;
}
