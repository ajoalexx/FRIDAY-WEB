import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { useSettingsStore } from '@/stores/settingsStore';

export function AISettings() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const resetAISettings = useSettingsStore((s) => s.resetAISettings);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              System Instructions
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Defines FRIDAY&apos;s persona, formatting rules, and behavior across chats.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void resetAISettings()}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </Button>
        </div>

        <Textarea
          rows={4}
          value={settings.systemPrompt}
          onChange={(e) => void updateSettings({ systemPrompt: e.target.value })}
          placeholder="Enter system instructions for FRIDAY..."
        />

        {/* Temperature */}
        <div className="border-t border-border pt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-semibold text-foreground">
                Temperature
              </label>
              <p className="text-xs text-muted-foreground">
                Lower values are more deterministic; higher values increase creativity.
              </p>
            </div>
            <span className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              {settings.temperature.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0}
            max={2}
            step={0.05}
            value={[settings.temperature]}
            onValueChange={([val]) => void updateSettings({ temperature: val })}
          />
        </div>

        {/* Max Tokens */}
        <div className="border-t border-border pt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-semibold text-foreground">
                Maximum Tokens (num_predict)
              </label>
              <p className="text-xs text-muted-foreground">
                Maximum number of tokens generated per assistant response.
              </p>
            </div>
            <span className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              {settings.maxTokens}
            </span>
          </div>
          <Slider
            min={128}
            max={8192}
            step={128}
            value={[settings.maxTokens]}
            onValueChange={([val]) => void updateSettings({ maxTokens: val })}
          />
        </div>

        {/* Context Length */}
        <div className="border-t border-border pt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-semibold text-foreground">
                Context Length (num_ctx)
              </label>
              <p className="text-xs text-muted-foreground">
                Context window size allocated by Ollama for prompt + history.
              </p>
            </div>
            <span className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              {settings.contextLength}
            </span>
          </div>
          <Slider
            min={1024}
            max={32768}
            step={1024}
            value={[settings.contextLength]}
            onValueChange={([val]) => void updateSettings({ contextLength: val })}
          />
        </div>
      </div>
    </div>
  );
}
