import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cpu,
  Database,
  Info,
  Menu,
  PanelLeftOpen,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { AboutSettings } from '@/components/settings/AboutSettings';
import { AISettings } from '@/components/settings/AISettings';
import { DataSettings } from '@/components/settings/DataSettings';
import { GeneralSettings } from '@/components/settings/GeneralSettings';
import { OllamaSettings } from '@/components/settings/OllamaSettings';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSettingsStore } from '@/stores/settingsStore';

interface SettingsPageProps {
  onOpenMobileSidebar: () => void;
}

const VALID_TABS = new Set(['general', 'ollama', 'ai', 'data', 'about']);

export function SettingsPage({ onOpenMobileSidebar }: SettingsPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const sidebarCollapsed = useSettingsStore((s) => s.settings.sidebarCollapsed);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const paramTab = searchParams.get('tab') || 'general';
  const [activeTab, setActiveTab] = useState(
    VALID_TABS.has(paramTab) ? paramTab : 'general',
  );

  useEffect(() => {
    if (VALID_TABS.has(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [paramTab]);

  const handleTabChange = (next: string) => {
    setActiveTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/80 px-3 sm:px-6">
        <div className="flex items-center gap-2">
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

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Chat</span>
          </Button>
        </div>

        <h1 className="text-sm font-semibold text-foreground">Settings</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              FRIDAY Settings
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Configure your local workspace, Ollama connection, AI parameters, and
              browser storage.
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="flex w-full flex-wrap justify-start">
              <TabsTrigger value="general">
                <Sliders className="h-3.5 w-3.5" />
                <span>General</span>
              </TabsTrigger>
              <TabsTrigger value="ollama">
                <Cpu className="h-3.5 w-3.5" />
                <span>Ollama</span>
              </TabsTrigger>
              <TabsTrigger value="ai">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI</span>
              </TabsTrigger>
              <TabsTrigger value="data">
                <Database className="h-3.5 w-3.5" />
                <span>Data</span>
              </TabsTrigger>
              <TabsTrigger value="about">
                <Info className="h-3.5 w-3.5" />
                <span>About</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general">
              <GeneralSettings />
            </TabsContent>
            <TabsContent value="ollama">
              <OllamaSettings />
            </TabsContent>
            <TabsContent value="ai">
              <AISettings />
            </TabsContent>
            <TabsContent value="data">
              <DataSettings />
            </TabsContent>
            <TabsContent value="about">
              <AboutSettings />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
