import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Globe,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSettingsStore } from '@/stores/settingsStore';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/dateGroups';

export function OllamaSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const models = useSettingsStore((s) => s.models);
  const modelsLoading = useSettingsStore((s) => s.modelsLoading);
  const connectionStatus = useSettingsStore((s) => s.connectionStatus);
  const ollamaVersion = useSettingsStore((s) => s.ollamaVersion);
  const lastConnectionTest = useSettingsStore((s) => s.lastConnectionTest);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const testConnection = useSettingsStore((s) => s.testConnection);
  const refreshModels = useSettingsStore((s) => s.refreshModels);

  const [urlInput, setUrlInput] = useState(settings.ollamaUrl);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setUrlInput(settings.ollamaUrl);
  }, [settings.ollamaUrl]);

  const handleSaveAndTest = async () => {
    setTesting(true);
    const trimmed = urlInput.trim() || 'http://localhost:11434';
    await updateSettings({ ollamaUrl: trimmed });
    await testConnection(trimmed);
    setTesting(false);
  };

  const handleRefreshModels = async () => {
    await refreshModels(urlInput.trim() || settings.ollamaUrl);
  };

  const statusBadge = {
    connected: (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        <span>Connected{ollamaVersion ? ` (v${ollamaVersion})` : ''}</span>
      </Badge>
    ),
    checking: (
      <Badge variant="warning">
        <RefreshCw className="h-3 w-3 animate-spin" />
        <span>Checking...</span>
      </Badge>
    ),
    disconnected: (
      <Badge variant="destructive">
        <WifiOff className="h-3 w-3" />
        <span>Disconnected</span>
      </Badge>
    ),
    mixed_content_blocked: (
      <Badge variant="destructive">
        <AlertTriangle className="h-3 w-3" />
        <span>Mixed Content Blocked</span>
      </Badge>
    ),
    unknown: (
      <Badge variant="secondary">
        <Wifi className="h-3 w-3" />
        <span>Not Checked</span>
      </Badge>
    ),
  }[connectionStatus];

  return (
    <div className="space-y-6">
      {/* Server URL & Connection Test */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Ollama Server Endpoint
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Direct HTTP connection from your browser to local or remote Ollama.
            </p>
          </div>
          {statusBadge}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://localhost:11434"
            aria-label="Ollama server URL"
            className="font-mono text-xs"
          />
          <div className="flex gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => void handleSaveAndTest()}
              disabled={testing || connectionStatus === 'checking'}
            >
              <Wifi className="h-4 w-4" />
              <span>{testing ? 'Testing...' : 'Test Connection'}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleRefreshModels()}
              disabled={modelsLoading}
              title="Refresh models"
            >
              <RefreshCw
                className={cn('h-4 w-4', modelsLoading && 'animate-spin')}
              />
              <span>Refresh Models</span>
            </Button>
          </div>
        </div>

        {lastConnectionTest && !lastConnectionTest.ok && lastConnectionTest.error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <p className="font-medium">Connection Error</p>
            <p className="mt-1 opacity-90">{lastConnectionTest.error}</p>
          </div>
        )}

        {lastConnectionTest?.ok && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            Connected to Ollama v{lastConnectionTest.version ?? 'unknown'}. Found{' '}
            {models.length} installed {models.length === 1 ? 'model' : 'models'}.
          </div>
        )}
      </div>

      {/* Installed Models */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Available Models ({models.length})
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Discovered dynamically via GET /api/tags.
            </p>
          </div>
        </div>

        {models.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center">
            <Cpu className="mx-auto mb-2 h-6 w-6 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">No models loaded</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ensure Ollama is running and install a model (for example:{' '}
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px]">
                ollama pull llama3.2
              </code>
              ).
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-background/40">
            {models.map((model) => (
              <div
                key={model.name}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono font-medium text-foreground">
                    {model.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {[
                      model.details?.family,
                      model.details?.parameter_size,
                      model.details?.quantization_level,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Ollama model'}
                  </p>
                </div>
                <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {formatBytes(model.size)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Browser & Network Considerations */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Browser &amp; Network Configuration
          </h3>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">CORS Permissions:</strong> Because
            FRIDAY runs directly in your browser without a backend proxy, Ollama must
            allow requests from this origin. Start Ollama with{' '}
            <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground">
              OLLAMA_ORIGINS={typeof window !== 'undefined' ? window.location.origin : '*'}
            </code>{' '}
            (or <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground">OLLAMA_ORIGINS=*</code> for local development).
          </p>

          <p>
            <strong className="text-foreground">Mixed-Content Restrictions:</strong>{' '}
            If FRIDAY is hosted over <code className="font-mono">https://</code>,
            browsers block requests to remote <code className="font-mono">http://</code>{' '}
            Ollama URLs. Use an HTTPS reverse proxy with authentication for remote
            Ollama servers, or run FRIDAY locally over HTTP.
          </p>

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Never expose an unauthenticated Ollama instance directly to the public
              internet. Use a VPN, SSH tunnel, or authenticated TLS gateway for remote
              access.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
