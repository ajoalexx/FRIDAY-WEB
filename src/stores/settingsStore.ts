import { create } from 'zustand';
import { conversationRepository } from '@/database/conversationRepository';
import { testOllamaConnection } from '@/services/ollama/ollamaClient';
import { fetchInstalledModels } from '@/services/ollama/ollamaModels';
import type {
  OllamaConnectionStatus,
  OllamaConnectionTestResult,
  OllamaModel,
} from '@/types/ollama';
import { DEFAULT_SETTINGS, type AppSettings } from '@/types/settings';

interface SettingsState {
  settings: AppSettings;
  initialized: boolean;
  selectedModel: string;
  models: OllamaModel[];
  modelsLoading: boolean;
  modelsError: string | null;
  connectionStatus: OllamaConnectionStatus;
  ollamaVersion: string | null;
  lastConnectionTest: OllamaConnectionTestResult | null;

  initialize: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  resetAISettings: () => Promise<void>;
  setSelectedModel: (model: string) => Promise<void>;
  refreshModels: (overrideUrl?: string) => Promise<OllamaModel[]>;
  testConnection: (overrideUrl?: string) => Promise<OllamaConnectionTestResult>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: { ...DEFAULT_SETTINGS },
  initialized: false,
  selectedModel: '',
  models: [],
  modelsLoading: false,
  modelsError: null,
  connectionStatus: 'unknown',
  ollamaVersion: null,
  lastConnectionTest: null,

  initialize: async () => {
    if (get().initialized) return;

    const [loadedSettings, savedModel] = await Promise.all([
      conversationRepository.loadSettings(),
      conversationRepository.getSelectedModel(),
    ]);

    const initialModel = savedModel || loadedSettings.defaultModel || '';
    set({
      settings: loadedSettings,
      selectedModel: initialModel,
      initialized: true,
    });

    // Discover Ollama models & status in background
    await get().testConnection(loadedSettings.ollamaUrl);
  },

  updateSettings: async (patch) => {
    const nextSettings: AppSettings = {
      ...get().settings,
      ...patch,
    };
    set({ settings: nextSettings });
    await conversationRepository.saveSettings(nextSettings);

    if (patch.defaultModel !== undefined && patch.defaultModel && !get().selectedModel) {
      await get().setSelectedModel(patch.defaultModel);
    }
  },

  resetAISettings: async () => {
    await get().updateSettings({
      systemPrompt: DEFAULT_SETTINGS.systemPrompt,
      temperature: DEFAULT_SETTINGS.temperature,
      maxTokens: DEFAULT_SETTINGS.maxTokens,
      contextLength: DEFAULT_SETTINGS.contextLength,
    });
  },

  setSelectedModel: async (model) => {
    set({ selectedModel: model });
    await conversationRepository.setSelectedModel(model);
  },

  refreshModels: async (overrideUrl) => {
    const targetUrl = overrideUrl ?? get().settings.ollamaUrl;
    set({ modelsLoading: true, modelsError: null });

    try {
      const models = await fetchInstalledModels(targetUrl);
      const currentSelected = get().selectedModel;
      const defaultModel = get().settings.defaultModel;

      let nextSelected = currentSelected;
      const hasCurrent = models.some((m) => m.name === currentSelected);

      if (!hasCurrent) {
        if (defaultModel && models.some((m) => m.name === defaultModel)) {
          nextSelected = defaultModel;
        } else if (models.length > 0) {
          nextSelected = models[0].name;
        } else {
          nextSelected = '';
        }
      }

      set({
        models,
        modelsLoading: false,
        modelsError: null,
        connectionStatus: 'connected',
        selectedModel: nextSelected,
      });

      if (nextSelected && nextSelected !== currentSelected) {
        await conversationRepository.setSelectedModel(nextSelected);
      }

      return models;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch Ollama models.';
      set({
        modelsLoading: false,
        modelsError: message,
      });
      return [];
    }
  },

  testConnection: async (overrideUrl) => {
    const targetUrl = overrideUrl ?? get().settings.ollamaUrl;
    set({ connectionStatus: 'checking' });

    const result = await testOllamaConnection(targetUrl);
    set({
      connectionStatus: result.status,
      ollamaVersion: result.version ?? null,
      lastConnectionTest: result,
    });

    if (result.ok) {
      await get().refreshModels(targetUrl);
    } else {
      set({
        modelsError: result.error ?? 'Unable to connect to Ollama.',
      });
    }

    return result;
  },
}));
