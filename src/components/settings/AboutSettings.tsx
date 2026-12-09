import { Database, Lock, Sparkles, Terminal } from 'lucide-react';
import { FridayLogo } from '@/components/common/FridayLogo';

export function AboutSettings() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-5">
        <div className="flex items-center gap-4">
          <FridayLogo size="lg" showWordmark={false} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">FRIDAY</h3>
              <span className="rounded-full border border-primary/30 bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary">
                v1.0.0
              </span>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Your intelligent companion.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Terminal className="h-4 w-4 text-primary" />
              <span>Direct Ollama API</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Communicates directly with Ollama via HTTP and NDJSON ReadableStream
              without any intermediary server or proxy.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Database className="h-4 w-4 text-primary" />
              <span>Local IndexedDB Storage</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              All conversations, messages, pins, and settings are persisted locally in
              your browser using Dexie.js.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Lock className="h-4 w-4 text-primary" />
              <span>100% Frontend-Only</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Zero telemetry, zero cloud databases, and zero external accounts required.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Full Markdown &amp; Multimodal</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              GFM Markdown, Highlight.js code blocks, file attachments, and vision
              image uploads supported.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
