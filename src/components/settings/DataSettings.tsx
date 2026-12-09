import { useRef, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { conversationRepository } from '@/database/conversationRepository';
import { useChatStore } from '@/stores/chatStore';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  createExportPayload,
  downloadJsonFile,
  validateImportPayload,
} from '@/utils/exportImport';

export function DataSettings() {
  const conversations = useChatStore((s) => s.conversations);
  const importChats = useChatStore((s) => s.importChats);
  const clearAllChats = useChatStore((s) => s.clearAllChats);
  const settings = useSettingsStore((s) => s.settings);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  const handleExport = async () => {
    try {
      const { conversations: allConvs, messages } =
        await conversationRepository.exportAll();
      const payload = createExportPayload(allConvs, messages, settings);
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadJsonFile(payload, `friday-conversations-${dateStr}.json`);
      setStatusMessage({
        type: 'success',
        text: `Exported ${allConvs.length} conversations and ${messages.length} messages.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to export data.',
      });
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const payload = validateImportPayload(parsed);
      const res = await importChats(payload, importMode);
      setStatusMessage({
        type: 'success',
        text: `Imported ${res.conversationsImported} conversations and ${res.messagesImported} messages (${importMode}).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import JSON file.',
      });
    }
  };

  const handleConfirmClear = async () => {
    await clearAllChats();
    setConfirmClearOpen(false);
    setStatusMessage({
      type: 'success',
      text: 'All local conversations and messages have been cleared.',
    });
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Export Conversations
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Download all {conversations.length} conversations and messages as a JSON backup.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" />
            <span>Export JSON</span>
          </Button>
        </div>

        <div className="border-t border-border pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Import Conversations
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Restore conversations from a FRIDAY JSON export file.
            </p>
            <div className="mt-2 flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="accent-primary"
                />
                <span className="text-foreground">Merge with existing</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="accent-primary"
                />
                <span className="text-foreground">Replace all</span>
              </label>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportFile(file);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              <span>Import JSON</span>
            </Button>
          </div>
        </div>

        <div className="border-t border-border pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-destructive">
              Clear Chat History
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Permanently delete all conversations and messages stored in IndexedDB.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => setConfirmClearOpen(true)}
            disabled={conversations.length === 0}
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All Chats</span>
          </Button>
        </div>
      </div>

      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear all chat history?</DialogTitle>
            <DialogDescription>
              This action permanently deletes all {conversations.length} conversations
              and messages from your browser&apos;s IndexedDB storage. Consider exporting
              a JSON backup first.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleConfirmClear()}>
              Clear Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
