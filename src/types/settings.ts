export type ThemeMode = 'dark' | 'light' | 'system';

export type ChatDensity = 'comfortable' | 'compact';

export type AppLanguage = 'en' | 'es' | 'fr' | 'de' | 'ja';

export interface AppSettings {
  // General
  theme: ThemeMode;
  defaultModel: string;
  language: AppLanguage;
  chatDensity: ChatDensity;
  sidebarCollapsed: boolean;

  // Ollama
  ollamaUrl: string;

  // AI Parameters
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  contextLength: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultModel: '',
  language: 'en',
  chatDensity: 'comfortable',
  sidebarCollapsed: false,
  ollamaUrl: 'http://localhost:11434',
  systemPrompt:
    'You are FRIDAY, an intelligent, helpful, and concise AI companion. Provide clear, accurate, and well-structured responses using Markdown when helpful.',
  temperature: 0.7,
  maxTokens: 2048,
  contextLength: 8192,
};
