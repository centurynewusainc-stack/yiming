import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  buildCompletionPayload,
  createEmptyCompletionError,
  readCompletion,
} = require('./deepseekCompletion');

describe('deepseekCompletion', () => {
  it('只在明确请求时启用官方 JSON Output', () => {
    const payload = buildCompletionPayload({
      model: 'deepseek-v4-flash',
      messages: [{ role: 'user', content: '请输出 JSON' }],
      config: { temperature: 0.4, topP: 0.9, maxOutputTokens: 8192 },
      responseFormat: 'json_object',
      thinking: 'disabled',
    });

    expect(payload.response_format).toEqual({ type: 'json_object' });
    expect(payload.thinking).toEqual({ type: 'disabled' });
    expect(payload.max_tokens).toBe(8192);
  });

  it('保留最终内容，并单独识别思考内容和结束原因', () => {
    expect(readCompletion({
      choices: [{
        finish_reason: 'stop',
        message: { content: ' {"ok":true} ', reasoning_content: 'internal' },
      }],
      usage: { completion_tokens: 20 },
    })).toMatchObject({
      content: '{"ok":true}',
      reasoningContent: 'internal',
      finishReason: 'stop',
    });
  });

  it('空最终内容必须成为显式错误，不能伪装成成功', () => {
    const completion = readCompletion({
      choices: [{ finish_reason: 'length', message: { content: '', reasoning_content: 'internal' } }],
      usage: { completion_tokens_details: { reasoning_tokens: 4096 } },
    });
    const error = createEmptyCompletionError(completion);

    expect(error.code).toBe('EMPTY_MODEL_CONTENT');
    expect(error.finishReason).toBe('length');
    expect(error.reasoningTokens).toBe(4096);
  });
});
