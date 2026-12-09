import { create } from 'zustand';
import { conversationRepository } from '@/database/conversationRepository';
import { streamOllamaChat } from '@/services/ollama/ollamaStreaming';
import type {
  Attachment,
  ChatMessage,
  Conversation,
  GenerationPhase,
  MessageFeedback,
} from '@/types/chat';
import type { OllamaChatMessagePayload } from '@/types/ollama';
import type { AppLanguage } from '@/types/settings';
import { buildUserContentWithAttachments } from '@/utils/attachments';
import type { FridayExportPayload } from '@/utils/exportImport';
import { useSettingsStore } from './settingsStore';

const LANGUAGE_INSTRUCTION: Record<AppLanguage, string | null> = {
  en: null,
  es: 'Please respond in Spanish unless the user explicitly asks for another language.',
  fr: 'Please respond in French unless the user explicitly asks for another language.',
  de: 'Please respond in German unless the user explicitly asks for another language.',
  ja: 'Please respond in Japanese unless the user explicitly asks for another language.',
};

function deriveConversationTitle(text: string, attachments?: Attachment[]): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean) {
    return clean.length > 52 ? `${clean.slice(0, 49)}...` : clean;
  }
  if (attachments && attachments.length > 0) {
    return attachments[0].name;
  }
  return 'New Chat';
}

function buildOllamaMessages(
  history: ChatMessage[],
  systemPrompt: string,
  language: AppLanguage,
): OllamaChatMessagePayload[] {
  const payload: OllamaChatMessagePayload[] = [];
  const langHint = LANGUAGE_INSTRUCTION[language];
  const combinedSystem = [systemPrompt.trim(), langHint].filter(Boolean).join('\n\n');

  if (combinedSystem) {
    payload.push({ role: 'system', content: combinedSystem });
  }

  for (const msg of history) {
    if (msg.isError) continue;
    if (msg.role === 'user') {
      const images =
        msg.attachments
          ?.filter((a) => a.type === 'image' && a.base64)
          .map((a) => a.base64 as string) ?? [];

      const textContent = buildUserContentWithAttachments(msg.content, msg.attachments);

      payload.push({
        role: 'user',
        content: textContent,
        ...(images.length > 0 ? { images } : {}),
      });
    } else {
      if (!msg.content) continue;
      payload.push({
        role: 'assistant',
        content: msg.content,
      });
    }
  }

  return payload;
}

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messagesByConversation: Record<string, ChatMessage[]>;
  searchQuery: string;
  isHydrated: boolean;

  isGenerating: boolean;
  streamingConversationId: string | null;
  streamingMessageId: string | null;
  generationPhase: GenerationPhase;
  generationError: string | null;
  abortController: AbortController | null;

  hydrate: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  selectConversation: (id: string | null) => Promise<void>;
  startNewChat: () => Promise<void>;
  renameConversation: (id: string, title: string) => Promise<void>;
  togglePinConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  setMessageFeedback: (
    conversationId: string,
    messageId: string,
    feedback: MessageFeedback,
  ) => Promise<void>;

  sendMessage: (content: string, attachments?: Attachment[]) => Promise<void>;
  stopGeneration: () => void;
  regenerateResponse: (conversationId: string, assistantMessageId: string) => Promise<void>;
  editUserMessageAndResend: (
    conversationId: string,
    userMessageId: string,
    newContent: string,
  ) => Promise<void>;
  importChats: (
    payload: FridayExportPayload,
    mode: 'merge' | 'replace',
  ) => Promise<{ conversationsImported: number; messagesImported: number }>;
  clearAllChats: () => Promise<void>;
  clearGenerationError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messagesByConversation: {},
  searchQuery: '',
  isHydrated: false,

  isGenerating: false,
  streamingConversationId: null,
  streamingMessageId: null,
  generationPhase: 'idle',
  generationError: null,
  abortController: null,

  hydrate: async () => {
    if (get().isHydrated) return;

    const [conversations, allMessages, savedActiveId] = await Promise.all([
      conversationRepository.listConversations(),
      conversationRepository.getAllMessages(),
      conversationRepository.getActiveConversationId(),
    ]);

    const grouped: Record<string, ChatMessage[]> = {};
    for (const msg of allMessages) {
      if (!grouped[msg.conversationId]) {
        grouped[msg.conversationId] = [];
      }
      grouped[msg.conversationId].push(msg);
    }

    const activeExists =
      savedActiveId !== null && conversations.some((c) => c.id === savedActiveId);

    set({
      conversations,
      messagesByConversation: grouped,
      activeConversationId: activeExists ? savedActiveId : null,
      isHydrated: true,
    });
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  selectConversation: async (id) => {
    set({ activeConversationId: id, generationError: null });
    await conversationRepository.setActiveConversationId(id);

    if (id && !get().messagesByConversation[id]) {
      const messages = await conversationRepository.getMessages(id);
      set((state) => ({
        messagesByConversation: {
          ...state.messagesByConversation,
          [id]: messages,
        },
      }));
    }

    if (id) {
      const conv = get().conversations.find((c) => c.id === id);
      if (conv?.model) {
        const models = useSettingsStore.getState().models;
        if (models.some((m) => m.name === conv.model)) {
          await useSettingsStore.getState().setSelectedModel(conv.model);
        }
      }
    }
  },

  startNewChat: async () => {
    if (get().isGenerating) {
      get().stopGeneration();
    }
    set({ activeConversationId: null, generationError: null });
    await conversationRepository.setActiveConversationId(null);
  },

  renameConversation: async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;

    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, title: trimmed } : c,
      ),
    }));

    await conversationRepository.updateConversation(id, { title: trimmed });
  },

  togglePinConversation: async (id) => {
    const target = get().conversations.find((c) => c.id === id);
    if (!target) return;
    const pinned = !target.pinned;

    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, pinned } : c,
      ),
    }));

    await conversationRepository.updateConversation(id, { pinned });
  },

  deleteConversation: async (id) => {
    if (get().isGenerating && get().streamingConversationId === id) {
      get().stopGeneration();
    }

    const wasActive = get().activeConversationId === id;

    set((state) => {
      const nextMap = { ...state.messagesByConversation };
      delete nextMap[id];
      return {
        conversations: state.conversations.filter((c) => c.id !== id),
        messagesByConversation: nextMap,
        activeConversationId: wasActive ? null : state.activeConversationId,
      };
    });

    await conversationRepository.deleteConversation(id);
    if (wasActive) {
      await conversationRepository.setActiveConversationId(null);
    }
  },

  setMessageFeedback: async (conversationId, messageId, feedback) => {
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((m) =>
          m.id === messageId ? { ...m, feedback } : m,
        ),
      },
    }));
    await conversationRepository.updateMessage(messageId, { feedback });
  },

  stopGeneration: () => {
    const controller = get().abortController;
    if (controller) {
      controller.abort();
    }
  },

  clearGenerationError: () => set({ generationError: null }),

  sendMessage: async (content, attachments = []) => {
    if (get().isGenerating) return;

    const trimmed = content.trim();
    if (!trimmed && attachments.length === 0) return;

    const settingsState = useSettingsStore.getState();
    const model = settingsState.selectedModel || settingsState.settings.defaultModel;

    if (!model) {
      set({
        generationError:
          'No Ollama model selected. Ensure Ollama is running and select an installed model.',
        generationPhase: 'error',
      });
      return;
    }

    const now = Date.now();
    let conversationId = get().activeConversationId;
    let isNewConversation = false;

    if (!conversationId) {
      isNewConversation = true;
      conversationId = crypto.randomUUID();
      const newConversation: Conversation = {
        id: conversationId,
        title: deriveConversationTitle(trimmed, attachments),
        pinned: false,
        model,
        createdAt: now,
        updatedAt: now,
      };

      set((state) => ({
        conversations: [newConversation, ...state.conversations],
        activeConversationId: conversationId,
        messagesByConversation: {
          ...state.messagesByConversation,
          [conversationId!]: [],
        },
      }));

      await Promise.all([
        conversationRepository.saveConversation(newConversation),
        conversationRepository.setActiveConversationId(conversationId),
      ]);
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId,
      role: 'user',
      content: trimmed,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: now,
    };

    const existingMessages = get().messagesByConversation[conversationId] ?? [];
    const nextHistory = [...existingMessages, userMessage];

    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId!]: nextHistory,
      },
      conversations: state.conversations
        .map((c) =>
          c.id === conversationId
            ? {
                ...c,
                model,
                updatedAt: now,
                ...(isNewConversation
                  ? {}
                  : c.title === 'New Chat'
                    ? { title: deriveConversationTitle(trimmed, attachments) }
                    : {}),
              }
            : c,
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
      generationError: null,
    }));

    await conversationRepository.saveMessage(userMessage);
    if (!isNewConversation) {
      await conversationRepository.updateConversation(conversationId, {
        model,
        updatedAt: now,
      });
    }

    await runAssistantStream(conversationId, nextHistory, model, set, get);
  },

  regenerateResponse: async (conversationId, assistantMessageId) => {
    if (get().isGenerating) return;

    const messages = get().messagesByConversation[conversationId] ?? [];
    const targetIdx = messages.findIndex((m) => m.id === assistantMessageId);
    if (targetIdx === -1) return;

    const targetMessage = messages[targetIdx];
    const preservedHistory = messages.slice(0, targetIdx);
    const hasUserPrompt = preservedHistory.some((m) => m.role === 'user');
    if (!hasUserPrompt) return;

    const settingsState = useSettingsStore.getState();
    const model =
      settingsState.selectedModel ||
      targetMessage.model ||
      settingsState.settings.defaultModel;

    if (!model) {
      set({
        generationError: 'No Ollama model selected. Select an installed model to regenerate.',
        generationPhase: 'error',
      });
      return;
    }

    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: preservedHistory,
      },
      generationError: null,
    }));

    await conversationRepository.deleteMessagesFromTimestamp(
      conversationId,
      targetMessage.createdAt,
    );

    await runAssistantStream(conversationId, preservedHistory, model, set, get);
  },

  editUserMessageAndResend: async (conversationId, userMessageId, newContent) => {
    if (get().isGenerating) return;
    const trimmed = newContent.trim();
    if (!trimmed) return;

    const messages = get().messagesByConversation[conversationId] ?? [];
    const targetIdx = messages.findIndex((m) => m.id === userMessageId);
    if (targetIdx === -1) return;

    const targetMsg = messages[targetIdx];
    if (targetMsg.role !== 'user') return;

    const updatedUserMsg: ChatMessage = {
      ...targetMsg,
      content: trimmed,
    };

    const nextHistory = [...messages.slice(0, targetIdx), updatedUserMsg];
    const cutoffMessages = messages.slice(targetIdx + 1);

    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: nextHistory,
      },
      generationError: null,
    }));

    await conversationRepository.saveMessage(updatedUserMsg);
    if (cutoffMessages.length > 0) {
      await conversationRepository.deleteMessagesFromTimestamp(
        conversationId,
        cutoffMessages[0].createdAt,
      );
    }

    const settingsState = useSettingsStore.getState();
    const model = settingsState.selectedModel || settingsState.settings.defaultModel;
    if (!model) {
      set({
        generationError: 'No Ollama model selected. Select an installed model to resend.',
        generationPhase: 'error',
      });
      return;
    }

    await runAssistantStream(conversationId, nextHistory, model, set, get);
  },

  importChats: async (payload, mode) => {
    const result = await conversationRepository.importPayload(payload, mode);
    const [conversations, allMessages] = await Promise.all([
      conversationRepository.listConversations(),
      conversationRepository.getAllMessages(),
    ]);

    const grouped: Record<string, ChatMessage[]> = {};
    for (const msg of allMessages) {
      if (!grouped[msg.conversationId]) {
        grouped[msg.conversationId] = [];
      }
      grouped[msg.conversationId].push(msg);
    }

    set({
      conversations,
      messagesByConversation: grouped,
      activeConversationId: mode === 'replace' ? null : get().activeConversationId,
    });

    if (mode === 'replace') {
      await conversationRepository.setActiveConversationId(null);
    }

    return result;
  },

  clearAllChats: async () => {
    if (get().isGenerating) {
      get().stopGeneration();
    }
    await conversationRepository.clearAllChats();
    set({
      conversations: [],
      messagesByConversation: {},
      activeConversationId: null,
      generationError: null,
    });
  },
}));

async function runAssistantStream(
  conversationId: string,
  history: ChatMessage[],
  model: string,
  set: (
    partial:
      | Partial<ChatState>
      | ((state: ChatState) => Partial<ChatState>),
  ) => void,
  get: () => ChatState,
): Promise<void> {
  const { settings } = useSettingsStore.getState();
  const assistantId = crypto.randomUUID();
  const createdAt = Date.now();
  const controller = new AbortController();

  const assistantMessage: ChatMessage = {
    id: assistantId,
    conversationId,
    role: 'assistant',
    content: '',
    model,
    feedback: null,
    createdAt,
  };

  set((state) => ({
    messagesByConversation: {
      ...state.messagesByConversation,
      [conversationId]: [...(state.messagesByConversation[conversationId] ?? []), assistantMessage],
    },
    isGenerating: true,
    streamingConversationId: conversationId,
    streamingMessageId: assistantId,
    generationPhase: 'connecting',
    generationError: null,
    abortController: controller,
  }));

  const ollamaMessages = buildOllamaMessages(
    history,
    settings.systemPrompt,
    settings.language,
  );

  try {
    const result = await streamOllamaChat({
      baseUrl: settings.ollamaUrl,
      model,
      messages: ollamaMessages,
      options: {
        temperature: settings.temperature,
        num_predict: settings.maxTokens,
        num_ctx: settings.contextLength,
      },
      signal: controller.signal,
      onPhaseChange: (phase) => {
        set({ generationPhase: phase });
      },
      onToken: (_token, fullContent) => {
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((m) =>
              m.id === assistantId ? { ...m, content: fullContent } : m,
            ),
          },
        }));
      },
    });

    const finalContent =
      result.content || (result.aborted ? '*Generation stopped.*' : '');
    const finishedAt = Date.now();
    const finalizedMessage: ChatMessage = {
      ...assistantMessage,
      content: finalContent,
    };

    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((m) =>
          m.id === assistantId ? finalizedMessage : m,
        ),
      },
      conversations: state.conversations
        .map((c) => (c.id === conversationId ? { ...c, updatedAt: finishedAt } : c))
        .sort((a, b) => b.updatedAt - a.updatedAt),
      isGenerating: false,
      streamingConversationId: null,
      streamingMessageId: null,
      generationPhase: 'idle',
      abortController: null,
    }));

    await Promise.all([
      conversationRepository.saveMessage(finalizedMessage),
      conversationRepository.updateConversation(conversationId, { updatedAt: finishedAt }),
    ]);
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Failed to receive response from Ollama.';

    const currentMessages = get().messagesByConversation[conversationId] ?? [];
    const existingAssistant = currentMessages.find((m) => m.id === assistantId);
    const partialText = existingAssistant?.content?.trim() ?? '';

    const errorAssistant: ChatMessage = {
      ...assistantMessage,
      content: partialText || errorMessage,
      isError: !partialText,
      errorDetails: errorMessage,
    };

    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((m) =>
          m.id === assistantId ? errorAssistant : m,
        ),
      },
      isGenerating: false,
      streamingConversationId: null,
      streamingMessageId: null,
      generationPhase: 'error',
      generationError: errorMessage,
      abortController: null,
    }));

    await conversationRepository.saveMessage(errorAssistant);
  }
}
