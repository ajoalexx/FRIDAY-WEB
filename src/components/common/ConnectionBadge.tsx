import { Link } from 'react-router-dom';
import { useSettingsStore } from '@/stores/settingsStore';
import { cn } from '@/utils/cn';

interface ConnectionBadgeProps {
  compact?: boolean;
  className?: string;
}

export function ConnectionBadge({ compact = false, className }: ConnectionBadgeProps) {
  const connectionStatus = useSettingsStore((s) => s.connectionStatus);
  const ollamaVersion = useSettingsStore((s) => s.ollamaVersion);

  const config = {
    connected: {
      dot: 'bg-emerald-400',
      label: ollamaVersion ? `Ollama v${ollamaVersion}` : 'Ollama Connected',
      shortLabel: 'Connected',
      ring: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
    },
    checking: {
      dot: 'bg-amber-400 animate-pulse',
      label: 'Connecting...',
      shortLabel: 'Checking',
      ring: 'border-amber-500/20 bg-amber-500/10 text-amber-400',
    },
    disconnected: {
      dot: 'bg-red-400',
      label: 'Ollama Offline',
      shortLabel: 'Offline',
      ring: 'border-red-500/20 bg-red-500/10 text-red-400',
    },
    mixed_content_blocked: {
      dot: 'bg-red-400',
      label: 'HTTPS Mixed Content',
      shortLabel: 'Blocked',
      ring: 'border-red-500/20 bg-red-500/10 text-red-400',
    },
    unknown: {
      dot: 'bg-muted-foreground',
      label: 'Ollama Unknown',
      shortLabel: 'Unknown',
      ring: 'border-border bg-surface text-muted-foreground',
    },
  }[connectionStatus];

  return (
    <Link
      to="/settings?tab=ollama"
      title="Configure Ollama connection"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors hover:opacity-85',
        config.ring,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', config.dot)} />
      <span className="truncate">{compact ? config.shortLabel : config.label}</span>
    </Link>
  );
}
