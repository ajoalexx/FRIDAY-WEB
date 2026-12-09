import type { ChatMessage, Conversation } from '@/types/chat';
import type { AppSettings } from '@/types/settings';

export interface FridayExportPayload {
  app: 'FRIDAY';
  version: number;
  exportedAt: string;
  conversations: Conversation[];
  messages: ChatMessage[];
  settings?: Partial<AppSettings>;
}

export function createExportPayload(
  conversations: Conversation[],
  messages: ChatMessage[],
  settings?: AppSettings,
): FridayExportPayload {
  return {
    app: 'FRIDAY',
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations,
    messages,
    settings,
  };
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateImportPayload(raw: unknown): FridayExportPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid JSON structure: expected an object.');
  }

  const candidate = raw as Partial<FridayExportPayload>;

  if (!Array.isArray(candidate.conversations) || !Array.isArray(candidate.messages)) {
    throw new Error(
      'Invalid FRIDAY backup file: missing "conversations" or "messages" arrays.',
    );
  }

  for (const conv of candidate.conversations) {
    if (!conv || typeof conv.id !== 'string' || typeof conv.title !== 'string') {
      throw new Error('Invalid conversation entry in backup file.');
    }
  }

  for (const msg of candidate.messages) {
    if (
      !msg ||
      typeof msg.id !== 'string' ||
      typeof msg.conversationId !== 'string' ||
      (msg.role !== 'user' && msg.role !== 'assistant') ||
      typeof msg.content !== 'string'
    ) {
      throw new Error('Invalid message entry in backup file.');
    }
  }

  return {
    app: 'FRIDAY',
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt:
      typeof candidate.exportedAt === 'string'
        ? candidate.exportedAt
        : new Date().toISOString(),
    conversations: candidate.conversations,
    messages: candidate.messages,
    settings: candidate.settings,
  };
}
