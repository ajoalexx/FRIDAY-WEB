import type { GenerationPhase } from '@/types/chat';
import type {
  OllamaChatMessagePayload,
  OllamaChatOptions,
  OllamaChatRequest,
  OllamaChatStreamChunk,
} from '@/types/ollama';
import {
  OllamaRequestError,
  classifyFetchError,
  normalizeOllamaUrl,
} from './ollamaClient';

export interface StreamChatParams {
  baseUrl: string;
  model: string;
  messages: OllamaChatMessagePayload[];
  options?: OllamaChatOptions;
  signal: AbortSignal;
  onPhaseChange?: (phase: GenerationPhase) => void;
  onToken: (token: string, fullContent: string) => void;
  onDone?: (chunk?: OllamaChatStreamChunk) => void;
}

export interface StreamChatResult {
  content: string;
  aborted: boolean;
  lastChunk?: OllamaChatStreamChunk;
}

export async function streamOllamaChat({
  baseUrl,
  model,
  messages,
  options,
  signal,
  onPhaseChange,
  onToken,
  onDone,
}: StreamChatParams): Promise<StreamChatResult> {
  const normalized = normalizeOllamaUrl(baseUrl);
  onPhaseChange?.('connecting');

  const payload: OllamaChatRequest = {
    model,
    messages,
    stream: true,
    options,
  };

  let response: Response;
  try {
    response = await fetch(`${normalized}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { content: '', aborted: true };
    }
    throw classifyFetchError(err, normalized);
  }

  if (!response.ok) {
    let errorMessage = `Ollama returned HTTP ${response.status}`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as { error?: string };
          errorMessage = parsed.error || text;
        } catch {
          errorMessage = text;
        }
      }
    } catch {
      // ignore body read failures
    }
    throw new OllamaRequestError(errorMessage, { status: response.status });
  }

  if (!response.body) {
    throw new OllamaRequestError('Ollama response stream body is empty.');
  }

  onPhaseChange?.('loading_model');

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullContent = '';
  let hasReceivedToken = false;
  let lastChunk: OllamaChatStreamChunk | undefined;

  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const chunk = JSON.parse(trimmed) as OllamaChatStreamChunk;
    if (chunk.error) {
      throw new OllamaRequestError(chunk.error);
    }

    lastChunk = chunk;
    const token = chunk.message?.content ?? '';

    if (token) {
      if (!hasReceivedToken) {
        hasReceivedToken = true;
        onPhaseChange?.('streaming');
      }
      fullContent += token;
      onToken(token, fullContent);
    }

    if (chunk.done) {
      onDone?.(chunk);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        processLine(line);
      }
    }

    const remaining = decoder.decode();
    if (remaining) {
      buffer += remaining;
    }
    if (buffer.trim()) {
      processLine(buffer);
    }

    onDone?.(lastChunk);
    return {
      content: fullContent,
      aborted: false,
      lastChunk,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      try {
        await reader.cancel();
      } catch {
        // ignore cancel error
      }
      return {
        content: fullContent,
        aborted: true,
        lastChunk,
      };
    }
    throw err instanceof OllamaRequestError ? err : classifyFetchError(err, normalized);
  } finally {
    reader.releaseLock();
  }
}
