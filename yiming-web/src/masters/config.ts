import type { AIProvider } from '../types';

/**
 * 应用API密钥配置
 * 如果在这里配置了API密钥，将优先使用此配置
 * 如果为空，则需要用户在设置中配置
 */
export const API_CONFIG = {
  DEEPSEEK_API_KEY: '' as string,
};

/**
 * DeepSeek 官方 OpenAI 兼容 API 配置。
 * `ark` 仍作为历史 provider 标识保留，以兼容已保存的浏览器设置。
 */
export const DEEPSEEK_CONFIG = {
  MODELS: {
    PRIMARY: 'deepseek-v4-flash',
    VISION: '',
    IMAGE_GENERATION: ''
  },
  ENDPOINTS: {
    BASE_URL: 'https://api.deepseek.com',
    CHAT_COMPLETIONS: '/chat/completions',
    MODELS_LIST: '/models'
  },
  GENERATION_CONFIG: {
    temperature: 0.7,
    topP: 0.9,
    maxOutputTokens: 4096
  },
  REQUEST_CONFIG: {
    TIMEOUT: 30000,
    VISION_TIMEOUT: 60000,
    VALIDATION_TIMEOUT: 10000
  },
  FILE_CONFIG: {
    SUPPORTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    MAX_FILE_SIZE: 2 * 1024 * 1024
  }
} as const;

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

function buildDeepSeekUrl(path: string): string {
  return `${normalizeBaseUrl(DEEPSEEK_CONFIG.ENDPOINTS.BASE_URL)}${path}`;
}

export function buildDeepSeekChatApiUrl(): string {
  return buildDeepSeekUrl(DEEPSEEK_CONFIG.ENDPOINTS.CHAT_COMPLETIONS);
}

export function buildDeepSeekModelsListUrl(): string {
  return buildDeepSeekUrl(DEEPSEEK_CONFIG.ENDPOINTS.MODELS_LIST);
}

/**
 * 根据 provider 构建 Chat Completions API URL
 */
export function buildChatApiUrl(provider: AIProvider, baseURL: string): string {
  if (provider === 'openai' && baseURL) {
    return `${normalizeBaseUrl(baseURL)}/chat/completions`;
  }
  return buildDeepSeekChatApiUrl();
}

/**
 * 根据 provider 构建模型列表 URL（用于验证 API key）
 */
export function buildModelsListUrl(provider: AIProvider, baseURL: string): string {
  if (provider === 'openai' && baseURL) {
    return `${normalizeBaseUrl(baseURL)}/models`;
  }
  return buildDeepSeekModelsListUrl();
}

/**
 * 根据 provider 获取模型名称
 */
export function getModelName(provider: AIProvider, model: string): string {
  if (provider === 'openai' && model) {
    return model;
  }
  return DEEPSEEK_CONFIG.MODELS.PRIMARY || model;
}

/**
 * 验证API密钥格式
 */
export function isValidApiKeyFormat(apiKey: string): boolean {
  const trimmedKey = apiKey.trim();
  if (trimmedKey.length < 10) {
    return false;
  }
  const apiKeyPattern = /^[A-Za-z0-9_-]+$/;
  return apiKeyPattern.test(trimmedKey);
}

export function isSupportedImageType(mimeType: string): boolean {
  return (DEEPSEEK_CONFIG.FILE_CONFIG.SUPPORTED_IMAGE_TYPES as readonly string[]).includes(mimeType);
}

export function isValidFileSize(fileSize: number): boolean {
  return fileSize > 0 && fileSize <= DEEPSEEK_CONFIG.FILE_CONFIG.MAX_FILE_SIZE;
}

export function getActiveApiKey(userApiKey?: string): string {
  if (API_CONFIG.DEEPSEEK_API_KEY && API_CONFIG.DEEPSEEK_API_KEY.trim().length > 0) {
    return API_CONFIG.DEEPSEEK_API_KEY.trim();
  }
  return (userApiKey || '').trim();
}

export function hasValidApiKey(userApiKey?: string): boolean {
  const activeKey = getActiveApiKey(userApiKey);
  return activeKey.length > 0 && isValidApiKeyFormat(activeKey);
}
