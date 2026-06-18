import { getSetting, setSetting, getAllSettings } from './db';

export interface AppConfig {
  theme: string;
  temperature: string;
  max_tokens: string;
  default_model: string;
}

export const DEFAULT_CONFIG: AppConfig = {
  theme: 'system',
  temperature: '0.7',
  max_tokens: '4000',
  default_model: 'deepseek-chat',
};

export async function getConfig(): Promise<AppConfig> {
  const settings = await getAllSettings();
  return {
    theme: settings.theme ?? DEFAULT_CONFIG.theme,
    temperature: settings.temperature ?? DEFAULT_CONFIG.temperature,
    max_tokens: settings.max_tokens ?? DEFAULT_CONFIG.max_tokens,
    default_model: settings.default_model ?? DEFAULT_CONFIG.default_model,
  };
}

export async function updateConfig(
  updates: Partial<AppConfig>
): Promise<AppConfig> {
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      await setSetting(key, String(value));
    }
  }
  return getConfig();
}

export function getApiKey(): string {
  return process.env.DEEPSEEK_API_KEY ?? '';
}

export function getDeepSeekBaseUrl(): string {
  return process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com';
}
