import { getApiKey, getDeepSeekBaseUrl, getConfig } from './config';
import type { PromptMessages } from './prompts';
import type { CacheStats } from '@/types';

interface DeepSeekUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  prompt_cache_hit_tokens: number;
  prompt_cache_miss_tokens: number;
}

interface DeepSeekResponse {
  choices: [{ message: { content: string } }];
  usage: DeepSeekUsage;
}

export interface DeepSeekResult {
  content: string;
  cacheStats: CacheStats;
}

// Pricing (per million tokens)
const INPUT_HIT_PRICE = 0.025;   // 缓存命中
const INPUT_MISS_PRICE = 3;      // 缓存未命中
const OUTPUT_PRICE = 6;          // 输出

export async function callDeepSeek(messages: PromptMessages[]): Promise<DeepSeekResult> {
  const apiKey = getApiKey();
  const baseUrl = getDeepSeekBaseUrl();
  const config = await getConfig();

  if (!apiKey || apiKey === 'sk-your-api-key-here') {
    throw new Error('请在设置中配置 DeepSeek API Key');
  }

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: config.default_model,
      messages,
      temperature: parseFloat(config.temperature),
      max_tokens: parseInt(config.max_tokens),
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DeepSeek API 错误 (${response.status}): ${errorText}`);
  }

  const data: DeepSeekResponse = await response.json();

  const usage = data.usage;
  const hitTokens = usage.prompt_cache_hit_tokens ?? 0;
  const missTokens = usage.prompt_cache_miss_tokens ?? usage.prompt_tokens;
  const totalInput = hitTokens + missTokens;
  const hitRate = totalInput > 0 ? hitTokens / totalInput : 0;

  const estimatedCost =
    (hitTokens / 1_000_000) * INPUT_HIT_PRICE +
    (missTokens / 1_000_000) * INPUT_MISS_PRICE +
    (usage.completion_tokens / 1_000_000) * OUTPUT_PRICE;

  return {
    content: data.choices[0].message.content,
    cacheStats: {
      hitTokens,
      missTokens,
      hitRate: Math.round(hitRate * 100),
      estimatedCost: Math.round(estimatedCost * 10000) / 10000,
    },
  };
}
