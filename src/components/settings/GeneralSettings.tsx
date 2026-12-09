import { Monitor, Moon, Sun } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSettingsStore } from '@/stores/settingsStore';
import type { AppLanguage, ChatDensity, ThemeMode } from '@/types/settings';
import { cn } from '@/utils/cn';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Moon }[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

const LANGUAGE_OPTIONS: { value: AppLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish (Español)' },
  { value: 'fr', label: 'French (Français)' },
  { value: 'de', label: 'German (Deutsch)' },
  { value: 'ja', label: 'Japanese (日本語)' },
];

const DENSITY_OPTIONS: { value: ChatDensity; label: string; desc: string }[] = [
  { value: 'comfortable', label: 'Comfortable', desc: 'Balanced spacing for reading' },
  { value: 'compact', label: 'Compact', desc: 'Tighter layout for dense chats' },
];

export function GeneralSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const models = useSettingsStore((s) => s.models);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Appearance</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Choose how FRIDAY looks across your workspace.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = settings.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void updateSettings({ theme: opt.value })}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background/60 text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border pt-5">
          <label className="text-sm font-semibold text-foreground">Default Model</label>
          <p className="mt-0.5 mb-2.5 text-xs text-muted-foreground">
            Automatically selected when starting a new session.
          </p>
          <Select
            value={settings.defaultModel || '__auto__'}
            onValueChange={(value) =>
              void updateSettings({ defaultModel: value === '__auto__' ? '' : value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a default model" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__auto__">Auto (First available Ollama model)</SelectItem>
              {models.map((m) => (
                <SelectItem key={m.name} value={m.name}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="border-t border-border pt-5">
          <label className="text-sm font-semibold text-foreground">Language</label>
          <p className="mt-0.5 mb-2.5 text-xs text-muted-foreground">
            Preferred response language instruction sent with your prompts.
          </p>
          <Select
            value={settings.language}
            onValueChange={(value) =>
              void updateSettings({ language: value as AppLanguage })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_OPTIONS.map((lang) => (
                <SelectItem key={lang.value} value={lang.value}>
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">Chat Density</h3>
          <p className="mt-0.5 mb-3 text-xs text-muted-foreground">
            Adjust vertical spacing between messages in the conversation thread.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DENSITY_OPTIONS.map((opt) => {
              const active = settings.chatDensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void updateSettings({ chatDensity: opt.value })}
                  className={cn(
                    'flex flex-col items-start rounded-xl border p-3 text-left transition-colors',
                    active
                      ? 'border-primary bg-primary/15'
                      : 'border-border bg-background/60 hover:bg-surface-hover',
                  )}
                >
                  <span
                    className={cn(
                      'text-sm font-medium',
                      active ? 'text-primary' : 'text-foreground',
                    )}
                  >
                    {opt.label}
                  </span>
                  <span className="mt-0.5 text-xs text-muted-foreground">
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
