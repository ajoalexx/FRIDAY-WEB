import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  PanelLeftClose,
  Search,
  Settings,
  SquarePen,
  X,
} from 'lucide-react';
import { ConnectionBadge } from '@/components/common/ConnectionBadge';
import { FridayLogo } from '@/components/common/FridayLogo';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useChatStore } from '@/stores/chatStore';
import { useSettingsStore } from '@/stores/settingsStore';
import type { Conversation } from '@/types/chat';
import { cn } from '@/utils/cn';
import { groupConversationsByDate } from '@/utils/dateGroups';
import { ConversationItem } from './ConversationItem';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const conversations = useChatStore((s) => s.conversations);
  const messagesByConversation = useChatStore((s) => s.messagesByConversation);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const searchQuery = useChatStore((s) => s.searchQuery);
  const setSearchQuery = useChatStore((s) => s.setSearchQuery);
  const selectConversation = useChatStore((s) => s.selectConversation);
  const startNewChat = useChatStore((s) => s.startNewChat);
  const renameConversation = useChatStore((s) => s.renameConversation);
  const togglePinConversation = useChatStore((s) => s.togglePinConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);

  const sidebarCollapsed = useSettingsStore((s) => s.settings.sidebarCollapsed);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;

    return conversations.filter((conv) => {
      if (conv.title.toLowerCase().includes(q)) return true;
      const msgs = messagesByConversation[conv.id] ?? [];
      return msgs.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [conversations, messagesByConversation, searchQuery]);

  const pinnedConversations = useMemo(
    () => filteredConversations.filter((c) => c.pinned),
    [filteredConversations],
  );

  const groupedUnpinned = useMemo(() => {
    const unpinned = filteredConversations.filter((c) => !c.pinned);
    return groupConversationsByDate(unpinned);
  }, [filteredConversations]);

  const handleNewChat = async () => {
    await startNewChat();
    if (location.pathname !== '/') {
      navigate('/');
    }
    onCloseMobile();
  };

  const handleSelectConversation = async (id: string) => {
    await selectConversation(id);
    if (location.pathname !== '/') {
      navigate('/');
    }
    onCloseMobile();
  };

  const handleOpenSettings = () => {
    navigate('/settings');
    onCloseMobile();
  };

  const handleCollapseDesktop = () => {
    void updateSettings({ sidebarCollapsed: true });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteConversation(pendingDelete.id);
    setPendingDelete(null);
  };

  const sidebarBody = (
    <aside className="flex h-full w-[272px] flex-col border-r border-border bg-sidebar text-sidebar-foreground">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="rounded-lg p-1 transition-opacity hover:opacity-85"
          title="FRIDAY Home"
        >
          <FridayLogo size="sm" />
        </button>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleCollapseDesktop}
            className="hidden md:inline-flex"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseMobile}
            className="md:hidden"
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* New Chat & Search */}
      <div className="space-y-2.5 px-3 pb-3">
        <Button
          onClick={handleNewChat}
          variant="outline"
          className="w-full justify-start gap-2.5 rounded-xl border-border bg-surface/80 font-medium hover:bg-surface"
        >
          <SquarePen className="h-4 w-4 text-primary" />
          <span>New Chat</span>
        </Button>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="h-8 w-full rounded-lg border border-border bg-surface/60 pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:bg-surface focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <MessageSquare className="mb-2 h-6 w-6 text-muted-foreground/50" />
            <p className="text-xs font-medium text-muted-foreground">
              {searchQuery ? 'No matching chats' : 'No conversations yet'}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground/75">
              {searchQuery
                ? 'Try a different keyword.'
                : 'Start a conversation with FRIDAY.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pinnedConversations.length > 0 && (
              <section>
                <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Pinned
                </div>
                <div className="space-y-0.5">
                  {pinnedConversations.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conversation={conv}
                      isActive={
                        location.pathname === '/' && activeConversationId === conv.id
                      }
                      onSelect={handleSelectConversation}
                      onRename={renameConversation}
                      onTogglePin={togglePinConversation}
                      onRequestDelete={setPendingDelete}
                    />
                  ))}
                </div>
              </section>
            )}

            {groupedUnpinned.map((group) => (
              <section key={group.label}>
                <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conversation={conv}
                      isActive={
                        location.pathname === '/' && activeConversationId === conv.id
                      }
                      onSelect={handleSelectConversation}
                      onRename={renameConversation}
                      onTogglePin={togglePinConversation}
                      onRequestDelete={setPendingDelete}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border p-3 space-y-2">
        <div className="flex items-center justify-between px-1">
          <ConnectionBadge compact />
          <span className="text-[11px] text-muted-foreground">Local DB</span>
        </div>

        <Button
          variant={location.pathname === '/settings' ? 'secondary' : 'ghost'}
          onClick={handleOpenSettings}
          className="w-full justify-start gap-2.5 rounded-xl px-2.5 text-sm"
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </Button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <div
        className={cn(
          'hidden md:block shrink-0 transition-[width] duration-200 ease-in-out overflow-hidden',
          sidebarCollapsed ? 'w-0' : 'w-[272px]',
        )}
      >
        <div className="h-full w-[272px]">{sidebarBody}</div>
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full w-[272px]">{sidebarBody}</div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete conversation?</DialogTitle>
            <DialogDescription>
              This will permanently remove &ldquo;{pendingDelete?.title}&rdquo; and all of
              its messages from local IndexedDB storage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
