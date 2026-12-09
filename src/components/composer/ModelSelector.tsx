import { ChevronDown, Cpu, RefreshCw } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSettingsStore } from '@/stores/settingsStore';
import { cn } from '@/utils/cn';

interface ModelSelectorProps {
  disabled?: boolean;
  className?: string;
}

export function ModelSelector({ disabled = false, className }: ModelSelectorProps) {
  const models = useSettingsStore((s) => s.models);
  const selectedModel = useSettingsStore((s) => s.selectedModel);
  const modelsLoading = useSettingsStore((s) => s.modelsLoading);
  const connectionStatus = useSettingsStore((s) => s.connectionStatus);
  const setSelectedModel = useSettingsStore((s) => s.setSelectedModel);
  const refreshModels = useSettingsStore((s) => s.refreshModels);

  const activeModel = models.find((m) => m.name === selectedModel);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          className={cn(
            'inline-flex h-8 max-w-[220px] items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50',
            className,
          )}
          title={selectedModel ? `Active model: ${selectedModel}` : 'Select Ollama model'}
        >
          <Cpu className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {modelsLoading
              ? 'Loading models...'
              : selectedModel ||
                (connectionStatus === 'connected' ? 'No models installed' : 'Select model')}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-64 max-h-72 overflow-y-auto">
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Ollama Models
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              void refreshModels();
            }}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            title="Refresh installed models"
          >
            <RefreshCw className={cn('h-3 w-3', modelsLoading && 'animate-spin')} />
            <span>Refresh</span>
          </button>
        </div>

        <DropdownMenuSeparator />

        {models.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-muted-foreground">
            {connectionStatus === 'connected'
              ? 'No models found in Ollama. Run "ollama pull <model>" to install one.'
              : 'Connect to Ollama to load installed models.'}
          </div>
        ) : (
          models.map((model) => {
            const isSelected = model.name === activeModel?.name || model.name === selectedModel;
            const paramSize = model.details?.parameter_size;
            return (
              <DropdownMenuItem
                key={model.name}
                onClick={() => void setSelectedModel(model.name)}
                className={cn(
                  'flex items-center justify-between gap-2',
                  isSelected && 'bg-primary/15 text-primary font-medium',
                )}
              >
                <span className="truncate">{model.name}</span>
                {paramSize && (
                  <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {paramSize}
                  </span>
                )}
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
