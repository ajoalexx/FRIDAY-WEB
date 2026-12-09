import type { ChatMessage, Conversation } from '@/types/chat';
import { DEFAULT_SETTINGS, type AppSettings } from '@/types/settings';
import type { FridayExportPayload } from '@/utils/exportImport';
import { db } from './db';

const SETTINGS_PREF_KEY = 'app_settings';
const ACTIVE_CONVERSATION_KEY = 'active_conversation_id';
const SELECTED_MODEL_KEY = 'selected_model';

export const conversationRepository = {
  async listConversations(): Promise<Conversation[]> {
    return db.conversations.orderBy('updatedAt').reverse().toArray();
  },

  async getConversation(id: string): Promise<Conversation | undefined> {
    return db.conversations.get(id);
  },

  async saveConversation(conversation: Conversation): Promise<void> {
    await db.conversations.put(conversation);
  },

  async updateConversation(
    id: string,
    patch: Partial<Conversation>,
  ): Promise<void> {
    await db.conversations.update(id, patch);
  },

  async deleteConversation(id: string): Promise<void> {
    await db.transaction('rw', db.conversations, db.messages, async () => {
      await db.messages.where('conversationId').equals(id).delete();
      await db.conversations.delete(id);
    });
  },

  async getMessages(conversationId: string): Promise<ChatMessage[]> {
    return db.messages
      .where('[conversationId+createdAt]')
      .between([conversationId, DexieMinKey], [conversationId, DexieMaxKey])
      .toArray();
  },

  async getAllMessages(): Promise<ChatMessage[]> {
    return db.messages.orderBy('createdAt').toArray();
  },

  async saveMessage(message: ChatMessage): Promise<void> {
    await db.messages.put(message);
  },

  async updateMessage(id: string, patch: Partial<ChatMessage>): Promise<void> {
    await db.messages.update(id, patch);
  },

  async deleteMessagesFromTimestamp(
    conversationId: string,
    fromCreatedAt: number,
  ): Promise<void> {
    await db.messages
      .where('conversationId')
      .equals(conversationId)
      .filter((msg) => msg.createdAt >= fromCreatedAt)
      .delete();
  },

  async deleteMessage(id: string): Promise<void> {
    await db.messages.delete(id);
  },

  async clearAllChats(): Promise<void> {
    await db.transaction('rw', db.conversations, db.messages, db.preferences, async () => {
      await db.messages.clear();
      await db.conversations.clear();
      await db.preferences.delete(ACTIVE_CONVERSATION_KEY);
    });
  },

  async exportAll(): Promise<{
    conversations: Conversation[];
    messages: ChatMessage[];
  }> {
    const [conversations, messages] = await Promise.all([
      db.conversations.orderBy('updatedAt').reverse().toArray(),
      db.messages.orderBy('createdAt').toArray(),
    ]);
    return { conversations, messages };
  },

  async importPayload(
    payload: FridayExportPayload,
    mode: 'merge' | 'replace' = 'merge',
  ): Promise<{ conversationsImported: number; messagesImported: number }> {
    await db.transaction('rw', db.conversations, db.messages, async () => {
      if (mode === 'replace') {
        await db.messages.clear();
        await db.conversations.clear();
      }
      if (payload.conversations.length > 0) {
        await db.conversations.bulkPut(payload.conversations);
      }
      if (payload.messages.length > 0) {
        await db.messages.bulkPut(payload.messages);
      }
    });

    return {
      conversationsImported: payload.conversations.length,
      messagesImported: payload.messages.length,
    };
  },

  async loadSettings(): Promise<AppSettings> {
    const record = await db.preferences.get(SETTINGS_PREF_KEY);
    if (!record || typeof record.value !== 'object' || !record.value) {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      ...DEFAULT_SETTINGS,
      ...(record.value as Partial<AppSettings>),
    };
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    await db.preferences.put({
      key: SETTINGS_PREF_KEY,
      value: settings,
    });
  },

  async getActiveConversationId(): Promise<string | null> {
    const record = await db.preferences.get(ACTIVE_CONVERSATION_KEY);
    return typeof record?.value === 'string' ? record.value : null;
  },

  async setActiveConversationId(id: string | null): Promise<void> {
    if (!id) {
      await db.preferences.delete(ACTIVE_CONVERSATION_KEY);
      return;
    }
    await db.preferences.put({ key: ACTIVE_CONVERSATION_KEY, value: id });
  },

  async getSelectedModel(): Promise<string> {
    const record = await db.preferences.get(SELECTED_MODEL_KEY);
    return typeof record?.value === 'string' ? record.value : '';
  },

  async setSelectedModel(model: string): Promise<void> {
    await db.preferences.put({ key: SELECTED_MODEL_KEY, value: model });
  },
};

// Dexie inclusive compound index bounds
const DexieMinKey = -Infinity;
const DexieMaxKey = Infinity;
