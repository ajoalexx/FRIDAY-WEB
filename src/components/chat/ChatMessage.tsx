import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Pencil,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { FridayLogo } from '@/components/common/FridayLogo';
import { Button } from '@/components/ui/button';
import type { ChatMessage as ChatMessageType, GenerationPhase, MessageFeedback } from '@/types/chat';
import type { ChatDensity } from '@/types/settings';
import { cn } from '@/utils/cn';
import { formatBytes, formatRelativeTime } from '@/utils/dateGroups';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatMessageProps {
  message: ChatMessageType;
  density: ChatDensity;
  isStreaming: boolean;
  generationPhase: GenerationPhase;
  disableActions: boolean;
  onCopy: (content: string) => void;
  onRegenerate: (messageId: string) => void;
  onEditUserMessage: (messageId: string, newContent: string) => void;
  onFeedback: (messageId: string, feedback: MessageFeedback) => void;
}

export function ChatMessage({
  message,
  density,
  isStreaming,
  generationPhase,
  disableActions,
  onRegenerate,
  onEditUserMessage,
  onFeedback,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);

  const isUser = message.role === 'user';
  const compact = density === 'compact';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setIsEditing(false);
    onEditUserMessage(message.id, trimmed);
  };

  if (isUser) {
    return (
      <div className={cn('group flex justify-end', compact ? 'py-1.5' : 'py-3')}>
        <div className="flex max-w-[85%] flex-col items-end gap-1.5 sm:max-w-[75%]">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) =>
                att.type === 'image' && att.dataUrl ? (
                  <img
                    key={att.id}
                    src={att.dataUrl}
                    alt={att.name}
                    className="max-h-52 rounded-xl border border-border object-cover shadow-sm"
                  />
                ) : (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                  >
                    <FileText className="h-4 w-4 text-primary" />
                    <div className="max-w-[160px]">
                      <p className="truncate font-medium text-foreground">{att.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatBytes(att.size)}
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          )}

          {isEditing ? (
            <div className="w-full min-w-[260px] sm:min-w-[380px] rounded-2xl border border-primary/40 bg-surface p-3 shadow-sm">
              <textarea
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                rows={3}
                className="w-full resize-y bg-transparent text-sm text-foreground focus:outline-none"
                autoFocus
              />
              <div className="mt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditDraft(message.content);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleSaveEdit}>
                  Save &amp; Send
                </Button>
              </div>
            </div>
          ) : (
            message.content && (
              <div className="rounded-2xl rounded-tr-md border border-border bg-surface px-4 py-2.5 text-sm leading-relaxed text-foreground shadow-sm">
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              </div>
            )
          )}

          {!isEditing && (
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <span className="mr-1 text-[11px] text-muted-foreground">
                {formatRelativeTime(message.createdAt)}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="rounded-md p-1 text-muted-foreground hover:bg-surface hover:text-foreground"
                title="Copy message"
                aria-label="Copy message"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                disabled={disableActions}
                onClick={() => {
                  setEditDraft(message.content);
                  setIsEditing(true);
                }}
                className="rounded-md p-1 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-40"
                title="Edit message"
                aria-label="Edit message"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Assistant message
  const showLoadingIndicator =
    isStreaming && !message.content && (generationPhase === 'connecting' || generationPhase === 'loading_model');

  return (
    <div className={cn('group flex items-start gap-3.5', compact ? 'py-2' : 'py-4')}>
      <div className="mt-0.5 shrink-0">
        <FridayLogo size="sm" showWordmark={false} />
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">FRIDAY</span>
          {message.model && (
            <span className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {message.model}
            </span>
          )}
          {isStreaming && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              {generationPhase === 'connecting'
                ? 'Connecting...'
                : generationPhase === 'loading_model'
                  ? 'Loading model...'
                  : 'Streaming'}
            </span>
          )}
        </div>

        {showLoadingIndicator ? (
          <div className="flex items-center gap-1.5 py-2">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse-dot" />
            <span
              className="h-2 w-2 rounded-full bg-primary animate-pulse-dot"
              style={{ animationDelay: '0.2s' }}
            />
            <span
              className="h-2 w-2 rounded-full bg-primary animate-pulse-dot"
              style={{ animationDelay: '0.4s' }}
            />
            <span className="ml-2 text-xs text-muted-foreground">
              {generationPhase === 'loading_model'
                ? 'Loading model into memory...'
                : 'Connecting to Ollama...'}
            </span>
          </div>
        ) : message.isError ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">Generation failed</p>
              <p className="text-xs opacity-90">{message.content}</p>
            </div>
          </div>
        ) : (
          <div className="relative">
            <MarkdownRenderer content={message.content} />
            {isStreaming && (
              <span
                className="ml-1 inline-block h-4 w-1.5 translate-y-0.5 rounded-sm bg-primary animate-pulse"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {!isStreaming && (
          <div className="flex items-center gap-1 pt-1 text-muted-foreground opacity-80 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs hover:bg-surface hover:text-foreground"
              title="Copy response"
              aria-label="Copy response"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={disableActions}
              onClick={() => onRegenerate(message.id)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs hover:bg-surface hover:text-foreground disabled:opacity-40"
              title="Regenerate response"
              aria-label="Regenerate response"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onFeedback(message.id, message.feedback === 'up' ? null : 'up')
              }
              className={cn(
                'rounded-md p-1 hover:bg-surface hover:text-foreground',
                message.feedback === 'up' && 'text-emerald-400',
              )}
              title="Good response"
              aria-label="Thumbs up"
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onFeedback(message.id, message.feedback === 'down' ? null : 'down')
              }
              className={cn(
                'rounded-md p-1 hover:bg-surface hover:text-foreground',
                message.feedback === 'down' && 'text-destructive',
              )}
              title="Bad response"
              aria-label="Thumbs down"
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>

            <span className="ml-1 text-[11px] text-muted-foreground/70">
              {formatRelativeTime(message.createdAt)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
