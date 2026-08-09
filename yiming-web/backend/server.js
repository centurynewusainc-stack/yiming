const express = require('express');
const cors = require('cors');
const axios = require('axios');
const multer = require('multer');
const { createShareSnapshotsRouter } = require('./modules/shareSnapshots');
const { createConsultationSyncRouter } = require('./modules/consultationSync');
const { createAuthRouter } = require('./modules/auth');
const { createTrustedDataRouter } = require('./modules/trustedData');
const { createKnowledgeRetrievalRouter } = require('./modules/knowledgeRetrieval');
const { createKnowledgeGraphRouter } = require('./modules/knowledgeGraph');
const { createOrchestratorRouter } = require('./modules/orchestrator');
const { startTimeSignalScheduler } = require('./jobs/timeSignalScheduler');
const { recordIncident, requestObservability } = require('./observability/runtime');
const {
  buildCompletionPayload,
  createEmptyCompletionError,
  readCompletion,
} = require('./services/deepseekCompletion');
const {
  assertProductionSecurity,
  isAllowedOrigin,
  parseAllowedOrigins,
} = require('./config/productionSecurity');
require('dotenv').config();

assertProductionSecurity(process.env);

const app = express();
const PORT = process.env.PORT || 3001;
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// 中间件配置
app.use(cors({
  origin: function (origin, callback) {
    // 允许本地开发和配置的域名
    const allowedOrigins = process.env.ALLOWED_ORIGINS ?
      parseAllowedOrigins(process.env.ALLOWED_ORIGINS) :
      ['http://localhost:5173', 'http://127.0.0.1:5173'];
    
    // 开发环境允许所有域名
    callback(null, isAllowedOrigin(origin, allowedOrigins));
  },
  credentials: true,
  exposedHeaders: ['X-AI-Provider', 'Deprecation']
}));

app.use(express.json({ limit: process.env.MAX_FILE_SIZE || '10mb' }));
app.use(requestObservability);
app.use(['/api/deepseek', '/api/gemini'], (req, res, next) => {
  res.setHeader('X-AI-Provider', 'deepseek');
  if (req.originalUrl.startsWith('/api/gemini/')) {
    res.setHeader('Deprecation', 'true');
  }
  next();
});
app.use('/api', createTrustedDataRouter({ generateText: generateOrchestratedText }));
app.use('/api', createKnowledgeRetrievalRouter());
app.use('/api', createKnowledgeGraphRouter());
app.use('/api', createOrchestratorRouter({ generateText: generateOrchestratedText }));

// 时间格式化工具函数
const getChinaTime = () => {
  const now = new Date();
  const chinaTime = new Date(now.getTime() + (8 * 60 * 60 * 1000)); // UTC+8
  return chinaTime.toISOString().replace('T', ' ').substring(0, 19) + ' CST';
};

// 文件上传配置（用于手相分析）
const upload = multer({
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
  }
});

// 解析User-Agent的函数
const parseUserAgent = (userAgent) => {
  if (!userAgent) return 'Unknown';
  
  // 检测操作系统
  let os = 'Unknown OS';
  if (userAgent.includes('Windows NT')) {
    const match = userAgent.match(/Windows NT (\d+\.\d+)/);
    if (match) {
      const version = match[1];
      const winVersions = {
        '10.0': 'Win10',
        '6.3': 'Win8.1',
        '6.2': 'Win8',
        '6.1': 'Win7'
      };
      os = winVersions[version] || `Win${version}`;
    } else {
      os = 'Windows';
    }
  } else if (userAgent.includes('Mac OS X')) {
    os = 'macOS';
  } else if (userAgent.includes('Linux')) {
    if (userAgent.includes('Android')) {
      os = 'Android';
    } else {
      os = 'Linux';
    }
  } else if (userAgent.includes('iPhone OS') || userAgent.includes('iOS')) {
    os = 'iOS';
  }
  
  // 检测浏览器
  let browser = 'Unknown Browser';
  if (userAgent.includes('Chrome/') && !userAgent.includes('Edg/')) {
    const match = userAgent.match(/Chrome\/(\d+)/);
    const version = match ? match[1] : '';
    browser = `Chrome${version ? `/${version}` : ''}`;
  } else if (userAgent.includes('Edg/')) {
    const match = userAgent.match(/Edg\/(\d+)/);
    const version = match ? match[1] : '';
    browser = `Edge${version ? `/${version}` : ''}`;
  } else if (userAgent.includes('Firefox/')) {
    const match = userAgent.match(/Firefox\/(\d+)/);
    const version = match ? match[1] : '';
    browser = `Firefox${version ? `/${version}` : ''}`;
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) {
    browser = 'Safari';
  }
  
  return `${os} ${browser}`;
};

// 日志中间件
const logger = (req, res, next) => {
  const timestamp = getChinaTime();
  const userAgent = req.get('User-Agent') || 'Unknown';
  const parsedUA = parseUserAgent(userAgent);
  
  // 固定各字段的宽度以确保对齐
  const method = req.method.padEnd(4, ' ');        // GET, POST 等方法，固定4位
  const path = req.path.padEnd(25, ' ');           // 路径，固定25位
  const ip = req.ip.padEnd(15, ' ');               // IP地址，固定15位
  
  console.log(`[${timestamp}] ${method} ${path} - ${ip} - ${parsedUA}`);
  next();
};

app.use(logger);

// DeepSeek 官方 OpenAI 兼容 API 配置（当前 V4 为纯文本模型）
const DEEPSEEK_CONFIG = {
  BASE_URL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  ENDPOINTS: {
    CHAT_COMPLETIONS: '/chat/completions',
    MODELS_LIST: '/models'
  },
  MODELS: {
    PRIMARY: process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash',
    FALLBACK: process.env.DEEPSEEK_FALLBACK_MODEL || 'deepseek-v4-pro'
  },
  GENERATION_CONFIG: {
    temperature: 0.7,
    topP: 0.9,
    maxOutputTokens: 4096
  }
};

function normalizeBaseUrl(url) {
  return url.replace(/\/+$/, '');
}

function buildDeepSeekUrl(path) {
  return `${normalizeBaseUrl(DEEPSEEK_CONFIG.BASE_URL)}${path}`;
}

// 验证API Key
function validateApiKey() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY 环境变量未设置');
  }
  return apiKey;
}

function getTextModel() {
  if (!DEEPSEEK_CONFIG.MODELS.PRIMARY) {
    throw new Error('DEEPSEEK_MODEL 环境变量未设置');
  }
  return DEEPSEEK_CONFIG.MODELS.PRIMARY;
}

function getVisionModel() {
  throw new Error('DeepSeek V4 官方 API 当前不支持图像输入');
}

function getImageModel() {
  throw new Error('DeepSeek V4 官方 API 当前不支持图像生成');
}

function buildDeepSeekChatUrl() {
  return buildDeepSeekUrl(DEEPSEEK_CONFIG.ENDPOINTS.CHAT_COMPLETIONS);
}

function buildDeepSeekModelsUrl() {
  return buildDeepSeekUrl(DEEPSEEK_CONFIG.ENDPOINTS.MODELS_LIST);
}

function buildDeepSeekImageUrl() {
  throw new Error('DeepSeek V4 官方 API 当前不提供图像生成端点');
}

function buildDeepSeekHeaders(apiKey) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`
  };
}

function sendDeepSeekTextOnly(res, feature) {
  return res.status(501).json({
    error: `DeepSeek V4 官方 API 当前为纯文本模型，不支持${feature}`,
    code: 'DEEPSEEK_TEXT_ONLY',
    provider: 'deepseek'
  });
}

async function generateOrchestratedText({ prompt, maxOutputTokens, useFallbackModel }) {
  const apiKey = validateApiKey();
  const modelId = useFallbackModel && DEEPSEEK_CONFIG.MODELS.FALLBACK
    ? DEEPSEEK_CONFIG.MODELS.FALLBACK
    : getTextModel();
  const response = await axios.post(buildDeepSeekChatUrl(), {
    model: modelId,
    messages: [{ role: 'user', content: prompt }],
    temperature: DEEPSEEK_CONFIG.GENERATION_CONFIG.temperature,
    top_p: DEEPSEEK_CONFIG.GENERATION_CONFIG.topP,
    max_tokens: maxOutputTokens,
  }, {
    headers: buildDeepSeekHeaders(apiKey),
    timeout: 90_000,
  });
  return {
    text: response.data?.choices?.[0]?.message?.content || '',
    modelId,
    usage: {
      inputTokens: response.data?.usage?.prompt_tokens,
      outputTokens: response.data?.usage?.completion_tokens,
    },
  };
}

function convertPartToContent(part) {
  if (part?.text) {
    return { type: 'text', text: part.text };
  }

  const inlineData = part?.inline_data || part?.inlineData;
  const mimeType = inlineData?.mime_type || inlineData?.mimeType;
  const data = inlineData?.data;

  if (mimeType && data) {
    return {
      type: 'image_url',
      image_url: {
        url: `data:${mimeType};base64,${data}`
      }
    };
  }

  return null;
}

function buildMessageContent(parts = []) {
  const mappedParts = parts.map(convertPartToContent).filter(Boolean);

  if (mappedParts.length === 0) {
    return '';
  }

  const isAllText = mappedParts.every(part => part.type === 'text');
  if (isAllText) {
    return mappedParts.map(part => part.text).join('');
  }

  return mappedParts;
}

function convertContentsToMessages(contents = []) {
  return contents.map(content => ({
    role: content.role || 'user',
    content: buildMessageContent(content.parts || [])
  }));
}

// 错误处理中间件
const errorHandler = (error, req, res, next) => {
  console.error('API错误:', error);

  if (error.message === 'DEEPSEEK_API_KEY 环境变量未设置') {
    return res.status(503).json({
      error: error.message,
      code: 'DEEPSEEK_NOT_CONFIGURED',
      requestId: req.requestId,
    });
  }

  void recordIncident(error, req).catch((incidentError) => console.error('事件记录失败:', incidentError.message));
  
  if (error.response?.data?.error) {
    const deepSeekError = error.response.data.error;
    return res.status(error.response.status || 500).json({
      error: deepSeekError.message || '调用 DeepSeek API 失败',
      code: deepSeekError.code || 'DEEPSEEK_ERROR'
    });
  }
  
  res.status(500).json({
    error: process.env.NODE_ENV === 'production' ? '服务器内部错误' : (error.message || '服务器内部错误'),
    code: 'INTERNAL_ERROR',
    requestId: req.requestId,
  });
};

// ============= API 端点 =============

// 跑马灯配置存储（实际项目中应使用数据库）
let marqueeConfig = {
  enabled: false,
  messages: [
    "大师观天象，见你与我有缘！投25号一票，结下仙缘，福运自来！",
    "天机不可泄露，唯有有缘人可知。投25号，助我一臂之力，必有回报！",
    "占卜千年，今日遇你，实乃天意！投25号支持，共沐祥瑞之光！",
    "卦象显示，你我有缘相聚。投25号一票，结善缘，得福报！",
    "大师掐指一算，你是有福之人！投25号助力，福泽绵延！",
    "易经有云：积善之家必有余庆。投25号，善因结善果！",
    "观北斗七星，察天地变化。投25号支持，顺应天时地利！",
    "三生石上写姻缘，今日投票结善缘。25号等你来，福禄寿喜全！",
    "奇门遁甲显玄机，投25号者得天时。运势亨通财源广，贵人相助事业兴！"
  ],
  updateTime: Date.now(),
  updateTimeLocal: getChinaTime()
};

// 1. 健康检查
app.get('/api/health', (req, res) => {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    res.json({
      status: 'ok',
      timestamp: getChinaTime(),
      provider: 'deepseek',
      apiConfigured: !!apiKey,
      aiStatus: apiKey ? 'ready' : 'configuration_required',
      modelConfigured: !!DEEPSEEK_CONFIG.MODELS.PRIMARY,
      model: DEEPSEEK_CONFIG.MODELS.PRIMARY,
      baseUrl: DEEPSEEK_CONFIG.BASE_URL,
      version: '1.0.0'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});

// 2. 🌟 流式文本生成（重点功能）
app.post(['/api/deepseek/stream', '/api/gemini/stream'], async (req, res) => {
  
  try {
    const { prompt, maxTokens = 4096 } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    // 设置SSE响应头
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    const startTime = Date.now()

    const apiKey = validateApiKey();

    // 构建流式API请求
    const requestData = {
      model: getTextModel(),
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: DEEPSEEK_CONFIG.GENERATION_CONFIG.temperature,
      top_p: DEEPSEEK_CONFIG.GENERATION_CONFIG.topP,
      max_tokens: maxTokens,
      stream: true
    };

    // 发起流式请求
    const response = await axios.post(buildDeepSeekChatUrl(), requestData, {
      headers: buildDeepSeekHeaders(apiKey),
      responseType: 'stream',
      timeout: 60000
    });

    let accumulatedText = '';
    let lastSentLength = 0;
    let buffer = '';

    // 🔧 创建UTF-8解码器，处理流式数据中的多字节字符
    const decoder = new TextDecoder('utf-8', { stream: true });

    // 处理流式响应
    response.data.on('data', (chunk) => {
      buffer += decoder.decode(chunk, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine.startsWith('data:')) continue;

        const jsonStr = trimmedLine.replace(/^data:\s*/, '');
        if (jsonStr === '[DONE]') {
          return;
        }

        try {
          const data = JSON.parse(jsonStr);
          const delta = data.choices?.[0]?.delta?.content;

          if (delta) {
            accumulatedText += delta;
            const incrementalContent = accumulatedText.substring(lastSentLength);

            if (incrementalContent) {
              lastSentLength = accumulatedText.length;
              res.write(`data: ${JSON.stringify({
                content: incrementalContent,
                done: false,
                timestamp: Date.now(),
                localTime: getChinaTime()
              })}\n\n`);
            }
          }
        } catch (parseError) {
          // 忽略JSON解析错误
        }
      }
    });

    response.data.on('end', () => {
      // 🔧 处理剩余的字节（如果有的话）
      const finalChunk = decoder.decode();
      if (finalChunk) {
        buffer += finalChunk;
      }
      
      const totalTime = Date.now() - startTime;

      // 发送结束信号
      res.write(`data: ${JSON.stringify({
        content: '',
        done: true,
        totalLength: accumulatedText.length,
        totalTime: totalTime
      })}\n\n`);

      res.end();
    });

    response.data.on('error', (error) => {
      console.error('❌ 流式响应错误:', error.message);
      
      // 发送错误信息
      res.write(`data: ${JSON.stringify({
        error: error.message,
        done: true
      })}\n\n`);
      
      res.end();
    });

  } catch (error) {
    console.error('❌ 流式请求失败:', error.message);
    
    // 发送错误信息
    res.write(`data: ${JSON.stringify({
      error: error.message,
      done: true
    })}\n\n`);
    
    res.end();
  }
});

// 3. 标准文本生成（非流式，作为备用）
app.post(['/api/deepseek/generate', '/api/gemini/generate'], async (req, res) => {
  try {
    const {
      model,
      prompt,
      contents,
      generationConfig,
      temperature,
      topP,
      maxTokens,
      responseFormat,
      thinking,
    } = req.body;
    const isCanonicalDeepSeekRequest = req.path.startsWith('/api/deepseek/');

    if (isCanonicalDeepSeekRequest && (typeof prompt !== 'string' || !prompt.trim())) {
      return res.status(400).json({ error: 'prompt 参数是必需的' });
    }
    if (!isCanonicalDeepSeekRequest && !Array.isArray(contents)) {
      return res.status(400).json({ error: 'contents 参数是必需的且必须为数组' });
    }

    const apiKey = validateApiKey();
    const selectedModel = model || getTextModel();
    const config = {
      ...DEEPSEEK_CONFIG.GENERATION_CONFIG,
      ...generationConfig,
      ...(temperature === undefined ? {} : { temperature }),
      ...(topP === undefined ? {} : { topP }),
      ...(maxTokens === undefined ? {} : { maxOutputTokens: maxTokens }),
    };

    const completionMessages = isCanonicalDeepSeekRequest
      ? [{ role: 'user', content: prompt }]
      : convertContentsToMessages(contents);

    const requestCompletion = async (maxOutputTokens) => {
      const response = await axios.post(
        buildDeepSeekChatUrl(),
        buildCompletionPayload({
          model: selectedModel,
          messages: completionMessages,
          config: { ...config, maxOutputTokens },
          responseFormat,
          thinking,
        }),
        {
          headers: buildDeepSeekHeaders(apiKey),
          timeout: 120000,
        },
      );
      return readCompletion(response.data);
    };

    let completion = await requestCompletion(config.maxOutputTokens);
    if (!completion.content && responseFormat === 'json_object') {
      completion = await requestCompletion(Math.max(config.maxOutputTokens || 0, 8192));
    }
    if (!completion.content) {
      throw createEmptyCompletionError(completion);
    }

    if (isCanonicalDeepSeekRequest) {
      return res.json({
        provider: 'deepseek',
        model: selectedModel,
        content: completion.content,
        usage: completion.usage,
      });
    }

    return res.json({
      candidates: [{ content: { parts: [{ text: completion.content }] } }],
      usageMetadata: completion.usage,
    });
  } catch (error) {
    if (error.code === 'EMPTY_MODEL_CONTENT') {
      return res.status(502).json({
        error: error.message,
        code: error.code,
        finishReason: error.finishReason,
        reasoningTokens: error.reasoningTokens,
      });
    }
    errorHandler(error, req, res);
  }
});

// 4. 视觉分析（手相等图像分析）
app.post(['/api/deepseek/vision', '/api/gemini/vision'], upload.single('image'), async (req, res) => {
  return sendDeepSeekTextOnly(res, '图像输入');
  /* c8 ignore start -- 保留旧协议结构，未来接入独立视觉供应商时迁移 */
  try {
    const { model, contents, generationConfig } = req.body;
    
    if (!contents || !Array.isArray(contents)) {
      return res.status(400).json({ error: 'contents 参数是必需的且必须为数组' });
    }

    const apiKey = validateApiKey();
    const selectedModel = model || getVisionModel();
    const config = {
      ...DEEPSEEK_CONFIG.GENERATION_CONFIG,
      ...generationConfig
    };

    const messages = convertContentsToMessages(contents);

    const response = await axios.post(buildDeepSeekChatUrl(), {
      model: selectedModel,
      messages,
      temperature: config.temperature,
      top_p: config.topP,
      max_tokens: config.maxOutputTokens
    }, {
      headers: buildDeepSeekHeaders(apiKey),
      timeout: 60000
    });

    const generatedText = response.data?.choices?.[0]?.message?.content || '';
    res.json({
      candidates: [
        {
          content: {
            parts: [{ text: generatedText }]
          }
        }
      ],
      usageMetadata: response.data?.usage
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
  /* c8 ignore stop */
});

// 5. 流式视觉分析
app.post(['/api/deepseek/vision-stream', '/api/gemini/vision-stream'], upload.single('image'), async (req, res) => {
  return sendDeepSeekTextOnly(res, '流式图像分析');
  /* c8 ignore start -- 保留旧协议结构，未来接入独立视觉供应商时迁移 */
  try {
    const { model, contents, generationConfig } = req.body;
    
    if (!contents || !Array.isArray(contents)) {
      return res.status(400).json({ error: 'contents 参数是必需的且必须为数组' });
    }

    const apiKey = validateApiKey();
    const selectedModel = model || getVisionModel();
    const config = {
      ...DEEPSEEK_CONFIG.GENERATION_CONFIG,
      ...generationConfig
    };

    const messages = convertContentsToMessages(contents);
    const streamUrl = buildDeepSeekChatUrl();
    
    // 设置流式响应头
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    res.write('event: connected\n');
    res.write('data: {"status": "connected", "type": "vision"}\n\n');

    try {
      const response = await axios.post(streamUrl, {
        model: selectedModel,
        messages,
        temperature: config.temperature,
        top_p: config.topP,
        max_tokens: config.maxOutputTokens,
        stream: true
      }, {
        headers: buildDeepSeekHeaders(apiKey),
        responseType: 'stream',
        timeout: 60000
      });

      let buffer = '';
      let fullText = '';
      // 🔧 创建UTF-8解码器，处理流式数据中的多字节字符
      const visionDecoder = new TextDecoder('utf-8', { stream: true });

      response.data.on('data', (chunk) => {
        const chunkStr = visionDecoder.decode(chunk, { stream: true });
        buffer += chunkStr;

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith('data:')) continue;

          const jsonStr = trimmedLine.replace(/^data:\s*/, '');
          if (jsonStr === '[DONE]') {
            res.write('event: done\n');
            res.write(`data: ${JSON.stringify({
              finishReason: 'stop',
              finalText: fullText,
              type: 'vision',
              timestamp: Date.now(),
              localTime: getChinaTime()
            })}\n\n`);
            res.end();
            return;
          }

          try {
            const data = JSON.parse(jsonStr);
            const delta = data.choices?.[0]?.delta?.content;

            if (delta) {
              fullText += delta;
              res.write('event: data\n');
              res.write(`data: ${JSON.stringify({
                text: fullText,
                type: 'vision',
                timestamp: Date.now(),
                localTime: getChinaTime()
              })}\n\n`);
            }
          } catch (parseError) {
            if (process.env.NODE_ENV === 'development') {
              console.warn('视觉JSON解析错误:', parseError.message);
            }
          }
        }
      });

      response.data.on('end', () => {
        const finalChunk = visionDecoder.decode();
        if (finalChunk) {
          buffer += finalChunk;
        }
        
        if (!res.destroyed) {
          res.write('event: end\n');
          res.write('data: {"status": "completed", "type": "vision"}\n\n');
          res.end();
        }
      });

      response.data.on('error', (error) => {
        if (!res.destroyed) {
          res.write('event: error\n');
          res.write(`data: ${JSON.stringify({ error: error.message, type: "vision" })}\n\n`);
          res.end();
        }
      });

    } catch (streamError) {
      if (!res.destroyed) {
        res.write('event: error\n');
        res.write(`data: ${JSON.stringify({ 
          error: '视觉流式连接失败',
          details: streamError.message 
        })}\n\n`);
        res.end();
      }
    }

  } catch (error) {
    if (!res.destroyed) {
      res.status(500).json({
        error: '无法建立视觉流式连接',
        details: error.message
      });
    }
  }
  /* c8 ignore stop */
});

// 6. API Key 验证
app.get('/api/validate', async (req, res) => {
  try {
    const apiKey = validateApiKey();

    // 调用 DeepSeek 模型列表接口验证密钥
    const response = await axios.get(buildDeepSeekModelsUrl(), {
      headers: buildDeepSeekHeaders(apiKey),
      timeout: 10000
    });

    const modelCount = Array.isArray(response.data?.data) ? response.data.data.length : 0;
    res.json({
      valid: true,
      configured: true,
      models: modelCount,
      message: 'API密钥验证成功'
    });
  } catch (error) {
    res.status(400).json({
      valid: false,
      configured: !!process.env.DEEPSEEK_API_KEY,
      message: error.message || 'API密钥验证失败'
    });
  }
});

// 6.5. 模型生成测试（实际调用模型生成内容）
app.get('/api/test-model', async (req, res) => {
  try {
    const { model } = req.query;
    const selectedModel = model || getTextModel();
    const apiKey = validateApiKey();

    console.log(`[${getChinaTime()}] 🧪 开始测试模型: ${selectedModel}`);

    // 构建测试请求
    const testPrompt = '请用一句话回答：1+1等于几？';

    const response = await axios.post(buildDeepSeekChatUrl(), {
      model: selectedModel,
      messages: [
        {
          role: 'user',
          content: testPrompt
        }
      ],
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 500
    }, {
      headers: buildDeepSeekHeaders(apiKey),
      timeout: 15000
    });
    
    const generatedText = response.data?.choices?.[0]?.message?.content || '';

    if (!generatedText) {
      console.warn('⚠️ 响应文本为空，完整响应结构:', JSON.stringify(response.data, null, 2));
    }

    const finishReason = response.data?.choices?.[0]?.finish_reason || null;

    res.json({
      success: true,
      model: selectedModel,
      testPrompt: testPrompt,
      response: generatedText || '(响应为空，可能是token限制导致)',
      finishReason: finishReason,
      usage: response.data?.usage,
      warning: !generatedText ? '响应文本为空，finishReason: ' + finishReason : undefined,
      message: generatedText ? '模型测试成功' : '模型响应成功但文本为空'
    });
    
    console.log(`[${getChinaTime()}] ✅ 模型测试成功: ${selectedModel}`);
    
  } catch (error) {
    console.error(`[${getChinaTime()}] ❌ 模型测试失败:`, error.message);
    
    const errorDetails = error.response?.data?.error || {};
    res.status(error.response?.status || 500).json({
      success: false,
      model: req.query.model || DEEPSEEK_CONFIG.MODELS.PRIMARY,
      configured: !!process.env.DEEPSEEK_API_KEY,
      message: error.message || '模型测试失败',
      error: {
        code: errorDetails.code || 'UNKNOWN_ERROR',
        message: errorDetails.message || error.message,
        status: error.response?.status
      }
    });
  }
});

// 7. 跑马灯消息接口
app.get('/api/marquee', (req, res) => {
  try {
    
    if (!marqueeConfig.enabled) {
      return res.json({
        enabled: false,
        message: '',
        updateTime: marqueeConfig.updateTime,
        updateTimeLocal: marqueeConfig.updateTimeLocal
      });
    }

    // 随机选择一条消息
    const randomMessage = marqueeConfig.messages[
      Math.floor(Math.random() * marqueeConfig.messages.length)
    ];

    res.json({
      enabled: true,
      message: randomMessage,
      updateTime: marqueeConfig.updateTime,
      updateTimeLocal: marqueeConfig.updateTimeLocal
    });

  } catch (error) {
    console.error('跑马灯接口错误:', error);
    res.status(500).json({
      enabled: false,
      message: '',
      error: '获取跑马灯消息失败'
    });
  }
});

// 8. 图生图接口（秦时明月头像生成）
app.post(['/api/deepseek/image-generation', '/api/gemini/image-generation'], async (req, res) => {
  return sendDeepSeekTextOnly(res, '图像生成');
  /* c8 ignore start -- 保留旧协议结构，未来接入独立图像供应商时迁移 */
  try {
    const { contents, generationConfig } = req.body;
    
    if (!contents || !Array.isArray(contents)) {
      return res.status(400).json({ error: 'contents 参数是必需的且必须为数组' });
    }

    const apiKey = validateApiKey();
    const imageGenModel = getImageModel();

    const [firstContent] = contents;
    const parts = firstContent?.parts || [];
    const textPart = parts.find(part => part.text);
    const imagePart = parts.find(part => part.inline_data || part.inlineData);
    const inlineData = imagePart?.inline_data || imagePart?.inlineData;

    if (!inlineData?.data || !(inlineData?.mime_type || inlineData?.mimeType)) {
      return res.status(400).json({ error: '图像生成缺少图像数据' });
    }

    const imageMimeType = inlineData.mime_type || inlineData.mimeType;
    const imageDataUrl = `data:${imageMimeType};base64,${inlineData.data}`;
    const promptText = textPart?.text || '';

    console.log(`[${getChinaTime()}] 🎨 开始图像生成请求 - 模型: ${imageGenModel}`);

    const response = await axios.post(buildDeepSeekImageUrl(), {
      model: imageGenModel,
      prompt: promptText,
      image: imageDataUrl,
      response_format: 'b64_json'
    }, {
      headers: buildDeepSeekHeaders(apiKey),
      timeout: 120000 // 图像生成需要更长时间
    });

    const imageBase64 = response.data?.data?.[0]?.b64_json || response.data?.data?.[0]?.b64Json;
    if (!imageBase64) {
      throw new Error('图像生成返回为空');
    }

    console.log(`[${getChinaTime()}] ✅ 图像生成成功`);
    res.json({
      candidates: [
        {
          content: {
            parts: [
              {
                inline_data: {
                  mime_type: imageMimeType,
                  data: imageBase64
                }
              }
            ]
          }
        }
      ]
    });
  } catch (error) {
    console.error(`[${getChinaTime()}] ❌ 图像生成失败:`, error.message);
    
    if (error.response?.data?.error) {
      const deepSeekError = error.response.data.error;
      return res.status(error.response.status || 500).json({
        error: deepSeekError.message || '图像生成失败',
        code: deepSeekError.code || 'IMAGE_GENERATION_ERROR'
      });
    }
    
    res.status(500).json({
      error: error.message || '图像生成服务器错误',
      code: 'INTERNAL_ERROR'
    });
  }
  /* c8 ignore stop */
});

app.use('/api', createShareSnapshotsRouter());
app.use('/api', createConsultationSyncRouter());
app.use('/api', createAuthRouter());

// 应用错误处理中间件
app.use(errorHandler);

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({
    error: '端点不存在',
    path: req.originalUrl
  });
});

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log('\n🚀 易明后端服务已启动!');
  console.log(`📡 服务地址: http://localhost:${PORT}`);
  console.log(`🌐 局域网地址: http://[你的IP]:${PORT}`);
  console.log(`🔧 环境: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.DATA_STORE === 'postgres' && process.env.TIME_SIGNAL_SCHEDULER === '1') {
    startTimeSignalScheduler({ onError: (error) => console.error('阶段信号失效任务失败:', error.message) });
    console.log('🕰️ 阶段信号失效任务已启用');
  }
  
  try {
    validateApiKey();
    console.log('✅ DeepSeek API 密钥已配置');
  } catch (error) {
    console.log('❌ DeepSeek API 密钥未配置:', error.message);
    console.log('   请在 backend/.env 文件中设置 DEEPSEEK_API_KEY');
  }
  
  console.log('\n可用端点:');
  console.log('  GET  /api/health          - 健康检查');
  console.log('  POST /api/deepseek/stream   - DeepSeek 流式文本');
  console.log('  POST /api/deepseek/generate - DeepSeek 标准文本');
  console.log('  POST /api/deepseek/vision   - 不支持：DeepSeek V4 纯文本');
  console.log('  POST /api/deepseek/vision-stream - 不支持：DeepSeek V4 纯文本');
  console.log('  POST /api/deepseek/image-generation - 不支持：DeepSeek V4 纯文本');
  console.log('  GET  /api/validate        - API密钥验证');
  console.log('  GET  /api/test-model      - 🧪 模型生成测试（实际调用模型）');
  console.log('  GET  /api/marquee         - 🎯 跑马灯消息');
  console.log('  POST /api/auth/register   - 🔐 账号注册');
  console.log('  POST /api/auth/login      - 🔐 账号登录');
  console.log('  POST /api/auth/logout     - 🔐 账号登出');
  console.log('  GET  /api/auth/me         - 🔐 当前账号');
  console.log('  POST /api/auth/bind-anonymous - 🔗 绑定匿名数据');
  console.log('\n');
}); 
