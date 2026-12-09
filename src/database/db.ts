import Dexie, { type Table } from 'dexie';
import type { ChatMessage, Conversation } from '@/types/chat';

export interface PreferenceRecord {
  key: string;
  value: unknown;
}

export class FridayDatabase extends Dexie {
  conversations!: Table<Conversation, string>;
  messages!: Table<ChatMessage, string>;
  preferences!: Table<PreferenceRecord, string>;

  constructor() {
    super('friday-db');
    this.version(1).stores({
      conversations: 'id, pinned, updatedAt, createdAt',
      messages: 'id, conversationId, createdAt, [conversationId+createdAt]',
      preferences: 'key',
    });
  }
}

export const db = new FridayDatabase();
