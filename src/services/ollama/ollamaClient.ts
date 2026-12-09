import type {
  OllamaConnectionTestResult,
  OllamaTagsResponse,
  OllamaVersionResponse,
} from '@/types/ollama';

export function normalizeOllamaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return 'http://localhost:11434';
  return trimmed.replace(/\/+$/, '');
}

export function isRemoteHttpFromHttps(targetUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.protocol !== 'https:') return false;

  try {
    const parsed = new URL(normalizeOllamaUrl(targetUrl));
    const isLocalhost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]';
    return parsed.protocol === 'http:' && !isLocalhost;
  } catch {
    return false;
  }
}

export class OllamaRequestError extends Error {
  readonly status?: number;
  readonly isCorsLikely: boolean;
  readonly isMixedContent: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      isCorsLikely?: boolean;
      isMixedContent?: boolean;
    },
  ) {
    super(message);
    this.name = 'OllamaRequestError';
    this.status = options?.status;
    this.isCorsLikely = Boolean(options?.isCorsLikely);
    this.isMixedContent = Boolean(options?.isMixedContent);
  }
}

export function classifyFetchError(err: unknown, baseUrl: string): OllamaRequestError {
  if (err instanceof OllamaRequestError) return err;

  const mixedContent = isRemoteHttpFromHttps(baseUrl);
  if (mixedContent) {
    return new OllamaRequestError(
      'Mixed content blocked: an HTTPS frontend cannot connect to a remote HTTP Ollama endpoint. Use HTTPS for Ollama or serve FRIDAY over HTTP/localhost.',
      { isMixedContent: true },
    );
  }

  if (err instanceof TypeError) {
    return new OllamaRequestError(
      `Unable to reach Ollama at ${baseUrl}. Ensure Ollama is running and CORS is enabled (OLLAMA_ORIGINS=*).`,
      { isCorsLikely: true },
    );
  }

  if (err instanceof Error) {
    return new OllamaRequestError(err.message);
  }

  return new OllamaRequestError('Unknown error connecting to Ollama.');
}

export async function getOllamaVersion(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<OllamaVersionResponse> {
  const normalized = normalizeOllamaUrl(baseUrl);
  try {
    const res = await fetch(`${normalized}/api/version`, {
      method: 'GET',
      signal,
    });
    if (!res.ok) {
      throw new OllamaRequestError(`Ollama responded with HTTP ${res.status}`, {
        status: res.status,
      });
    }
    return (await res.json()) as OllamaVersionResponse;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw classifyFetchError(err, normalized);
  }
}

export async function testOllamaConnection(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<OllamaConnectionTestResult> {
  const normalized = normalizeOllamaUrl(baseUrl);

  if (isRemoteHttpFromHttps(normalized)) {
    return {
      ok: false,
      status: 'mixed_content_blocked',
      isMixedContent: true,
      error:
        'Browser mixed-content restriction: HTTPS origin cannot connect to a non-localhost HTTP Ollama URL.',
    };
  }

  try {
    const [versionRes, tagsRes] = await Promise.all([
      fetch(`${normalized}/api/version`, { method: 'GET', signal }),
      fetch(`${normalized}/api/tags`, { method: 'GET', signal }),
    ]);

    if (!versionRes.ok) {
      throw new OllamaRequestError(`Version check failed (HTTP ${versionRes.status})`, {
        status: versionRes.status,
      });
    }
    if (!tagsRes.ok) {
      throw new OllamaRequestError(`Model list check failed (HTTP ${tagsRes.status})`, {
        status: tagsRes.status,
      });
    }

    const versionData = (await versionRes.json()) as OllamaVersionResponse;
    const tagsData = (await tagsRes.json()) as OllamaTagsResponse;

    return {
      ok: true,
      status: 'connected',
      version: versionData.version,
      modelsCount: Array.isArray(tagsData.models) ? tagsData.models.length : 0,
    };
  } catch (err) {
    const classified = classifyFetchError(err, normalized);
    return {
      ok: false,
      status: classified.isMixedContent ? 'mixed_content_blocked' : 'disconnected',
      error: classified.message,
      isCorsLikely: classified.isCorsLikely,
      isMixedContent: classified.isMixedContent,
    };
  }
}
