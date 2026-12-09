import { Menu, PanelLeftOpen, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConnectionBadge } from '@/components/common/ConnectionBadge';
import { Button } from '@/components/ui/button';
import { useSettingsStore } from '@/stores/settingsStore';

interface ChatHeaderProps {
  title: string;
  onOpenMobileSidebar: () => void;
}

export function ChatHeader({ title, onOpenMobileSidebar }: ChatHeaderProps) {
  const sidebarCollapsed = useSettingsStore((s) => s.settings.sidebarCollapsed);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/80 px-3 sm:px-4 backdrop-blur-sm">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          className="md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        {sidebarCollapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => void updateSettings({ sidebarCollapsed: false })}
            className="hidden md:inline-flex"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        )}

        <h2 className="truncate text-sm font-medium text-foreground">{title}</h2>
      </div>

      <div className="flex items-center gap-2">
        <ConnectionBadge className="hidden sm:inline-flex" />
        <Button asChild variant="ghost" size="icon" aria-label="Settings" title="Settings">
          <Link to="/settings">
            <Settings className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
