function normalizeResponseFormat(responseFormat) {
  if (responseFormat === 'json_object') {
    return { type: 'json_object' };
  }
  return undefined;
}

function buildCompletionPayload({ model, messages, config, responseFormat, thinking }) {
  const payload = {
    model,
    messages,
    temperature: config.temperature,
    top_p: config.topP,
    max_tokens: config.maxOutputTokens,
  };
  const normalizedFormat = normalizeResponseFormat(responseFormat);
  if (normalizedFormat) payload.response_format = normalizedFormat;
  if (thinking === 'disabled') payload.thinking = { type: 'disabled' };
  return payload;
}

function readCompletion(data) {
  const choice = data?.choices?.[0] || {};
  const message = choice.message || {};
  return {
    content: typeof message.content === 'string' ? message.content.trim() : '',
    reasoningContent: typeof message.reasoning_content === 'string'
      ? message.reasoning_content
      : '',
    finishReason: choice.finish_reason || null,
    usage: data?.usage,
  };
}

function createEmptyCompletionError(completion) {
  const error = new Error('DeepSeek 未返回最终内容');
  error.code = 'EMPTY_MODEL_CONTENT';
  error.finishReason = completion.finishReason;
  error.reasoningTokens = completion.usage?.completion_tokens_details?.reasoning_tokens
    ?? completion.usage?.reasoning_tokens
    ?? null;
  return error;
}

module.exports = {
  buildCompletionPayload,
  createEmptyCompletionError,
  normalizeResponseFormat,
  readCompletion,
};
