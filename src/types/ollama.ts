export interface OllamaModelDetails {
  parent_model?: string;
  format?: string;
  family?: string;
  families?: string[] | null;
  parameter_size?: string;
  quantization_level?: string;
}

export interface OllamaModel {
  name: string;
  model: string;
  modified_at: string;
  size: number;
  digest: string;
  details?: OllamaModelDetails;
}

export interface OllamaTagsResponse {
  models: OllamaModel[];
}

export interface OllamaVersionResponse {
  version: string;
}

export interface OllamaChatMessagePayload {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];
}

export interface OllamaChatOptions {
  temperature?: number;
  num_predict?: number;
  num_ctx?: number;
}

export interface OllamaChatRequest {
  model: string;
  messages: OllamaChatMessagePayload[];
  stream: boolean;
  options?: OllamaChatOptions;
}

export interface OllamaChatStreamChunk {
  model: string;
  created_at: string;
  message?: {
    role: string;
    content: string;
  };
  done: boolean;
  done_reason?: string;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  error?: string;
}

export type OllamaConnectionStatus =
  | 'unknown'
  | 'checking'
  | 'connected'
  | 'disconnected'
  | 'mixed_content_blocked';

export interface OllamaConnectionTestResult {
  ok: boolean;
  status: OllamaConnectionStatus;
  version?: string;
  modelsCount?: number;
  error?: string;
  isCorsLikely?: boolean;
  isMixedContent?: boolean;
}
