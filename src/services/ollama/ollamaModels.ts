import type { OllamaModel, OllamaTagsResponse } from '@/types/ollama';
import {
  OllamaRequestError,
  classifyFetchError,
  normalizeOllamaUrl,
} from './ollamaClient';

export async function fetchInstalledModels(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<OllamaModel[]> {
  const normalized = normalizeOllamaUrl(baseUrl);

  try {
    const response = await fetch(`${normalized}/api/tags`, {
      method: 'GET',
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new OllamaRequestError(
        errorText || `Failed to fetch models (HTTP ${response.status})`,
        { status: response.status },
      );
    }

    const data = (await response.json()) as OllamaTagsResponse;
    const models = Array.isArray(data.models) ? data.models : [];

    return [...models].sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw classifyFetchError(err, normalized);
  }
}

export function isLikelyVisionModel(model: OllamaModel | undefined): boolean {
  if (!model) return false;
  const families = model.details?.families ?? [];
  if (families.some((f) => ['clip', 'mllama', 'vision'].includes(f.toLowerCase()))) {
    return true;
  }
  const lower = model.name.toLowerCase();
  return (
    lower.includes('vision') ||
    lower.includes('llava') ||
    lower.includes('vl') ||
    lower.includes('gemma3') ||
    lower.includes('moondream') ||
    lower.includes('minicpm-v')
  );
}
