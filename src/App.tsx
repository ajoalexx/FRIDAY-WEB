import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useThemeEffect } from '@/hooks/useTheme';
import { ChatPage } from '@/pages/ChatPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { useChatStore } from '@/stores/chatStore';
import { useSettingsStore } from '@/stores/settingsStore';

function AppShell() {
  const initializeSettings = useSettingsStore((s) => s.initialize);
  const hydrateChats = useChatStore((s) => s.hydrate);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useThemeEffect();

  useEffect(() => {
    void (async () => {
      await initializeSettings();
      await hydrateChats();
    })();
  }, [initializeSettings, hydrateChats]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <Routes>
          <Route
            path="/"
            element={
              <ChatPage onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
            }
          />
          <Route
            path="/settings"
            element={
              <SettingsPage onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <TooltipProvider delayDuration={300}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </TooltipProvider>
  );
}

export default App;
