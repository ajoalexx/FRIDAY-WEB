export type MessageRole = 'system' | 'user' | 'assistant';

export type MessageFeedback = 'up' | 'down' | null;

export interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  size: number;
  /** Base64 string without data URL prefix for Ollama image payloads */
  base64?: string;
  /** Full data URL for rendering image previews */
  dataUrl?: string;
  /** Extracted UTF-8 text content for document/code files */
  textContent?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: Exclude<MessageRole, 'system'>;
  content: string;
  attachments?: Attachment[];
  model?: string;
  feedback?: MessageFeedback;
  createdAt: number;
  isError?: boolean;
  errorDetails?: string;
}

export interface Conversation {
  id: string;
  title: string;
  pinned: boolean;
  model: string;
  createdAt: number;
  updatedAt: number;
}

export type GenerationPhase = 'idle' | 'connecting' | 'loading_model' | 'streaming' | 'error';

export type DateGroupLabel =
  | 'Today'
  | 'Yesterday'
  | 'Previous 7 Days'
  | 'Previous 30 Days'
  | 'Older';
