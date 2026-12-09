import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bug,
  Code2,
  FileSearch,
  Lightbulb,
  PenLine,
  Settings,
} from 'lucide-react';
import { FridayLogo } from '@/components/common/FridayLogo';
import { Button } from '@/components/ui/button';
import { useSettingsStore } from '@/stores/settingsStore';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const SUGGESTED_PROMPTS = [
  {
    title: 'Write something for me.',
    description: 'Draft articles, emails, or creative copy',
    icon: PenLine,
    prompt: 'Write something for me. Ask me what topic, tone, and format I need.',
  },
  {
    title: 'Explain a complex topic.',
    description: 'Break down tough concepts clearly',
    icon: Lightbulb,
    prompt: 'Explain a complex topic. Ask me what concept I want to understand and my background level.',
  },
  {
    title: 'Help me build an application.',
    description: 'Architect features, components, and workflows',
    icon: Code2,
    prompt: 'Help me build an application. Ask me about my goal, preferred stack, and key requirements.',
  },
  {
    title: 'Debug my code.',
    description: 'Find root causes and clean fixes',
    icon: Bug,
    prompt: 'Debug my code. Ask me to share the code snippet, expected behavior, and error message.',
  },
  {
    title: 'Analyze a document.',
    description: 'Summarize key takeaways and action items',
    icon: FileSearch,
    prompt: 'Analyze a document. Let me paste or attach a file so you can summarize and analyze it.',
  },
];

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  const connectionStatus = useSettingsStore((s) => s.connectionStatus);
  const models = useSettingsStore((s) => s.models);
  const modelsError = useSettingsStore((s) => s.modelsError);

  const needsSetup =
    connectionStatus === 'disconnected' ||
    connectionStatus === 'mixed_content_blocked' ||
    (connectionStatus === 'connected' && models.length === 0);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl text-center">
        <div className="mb-5 flex justify-center">
          <FridayLogo size="lg" showWordmark={false} />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          FRIDAY
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Hello! How can I help you today?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your intelligent companion, ready to assist.
        </p>

        {needsSetup && (
          <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-left sm:flex-row sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="text-xs">
                <p className="font-medium text-foreground">
                  {connectionStatus === 'connected'
                    ? 'No Ollama models found'
                    : 'Ollama connection required'}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {modelsError ||
                    'Pull a model with Ollama (e.g. ollama pull llama3.2) or check your Ollama URL.'}
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="shrink-0">
              <Link to="/settings?tab=ollama">
                <Settings className="h-3.5 w-3.5" />
                <span>Configure</span>
              </Link>
            </Button>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
          {SUGGESTED_PROMPTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-surface/70 p-4 text-left transition-all hover:border-primary/40 hover:bg-surface"
              >
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-primary transition-colors group-hover:border-primary/30 group-hover:bg-primary/10">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
