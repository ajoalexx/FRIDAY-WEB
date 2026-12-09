import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ImagePlus, Paperclip, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { Attachment } from '@/types/chat';
import { processAttachmentFile } from '@/utils/attachments';
import { cn } from '@/utils/cn';
import { AttachmentPreview } from './AttachmentPreview';
import { ModelSelector } from './ModelSelector';

interface MessageComposerProps {
  onSend: (content: string, attachments: Attachment[]) => Promise<void>;
  onStop: () => void;
  isGenerating: boolean;
  draftText?: string;
  onDraftConsumed?: () => void;
}

const ACCEPTED_DOC_EXTENSIONS =
  '.txt,.md,.markdown,.json,.csv,.tsv,.js,.jsx,.ts,.tsx,.py,.rb,.go,.rs,.java,.c,.cpp,.h,.hpp,.cs,.php,.sh,.bash,.ps1,.html,.htm,.css,.scss,.xml,.yaml,.yml,.toml,.ini,.sql,.log';

export function MessageComposer({
  onSend,
  onStop,
  isGenerating,
  draftText,
  onDraftConsumed,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [text, adjustHeight]);

  useEffect(() => {
    if (draftText) {
      setText(draftText);
      onDraftConsumed?.();
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
  }, [draftText, onDraftConsumed]);

  const handleFiles = async (files: FileList | File[]) => {
    setAttachmentError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    const processed: Attachment[] = [];
    for (const file of list) {
      try {
        const attachment = await processAttachmentFile(file);
        processed.push(attachment);
      } catch (err) {
        setAttachmentError(
          err instanceof Error ? err.message : `Failed to attach ${file.name}`,
        );
      }
    }

    if (processed.length > 0) {
      setAttachments((prev) => [...prev, ...processed]);
    }
  };

  const handleSubmit = async () => {
    if (isGenerating) return;
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;

    const currentText = text;
    const currentAttachments = attachments;
    setText('');
    setAttachments([]);
    setAttachmentError(null);

    await onSend(currentText, currentAttachments);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const canSend = (text.trim().length > 0 || attachments.length > 0) && !isGenerating;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2">
      {attachmentError && (
        <div className="mb-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {attachmentError}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          'relative rounded-2xl border bg-surface shadow-lg transition-colors',
          isDragging
            ? 'border-primary ring-2 ring-primary/25'
            : 'border-border focus-within:border-primary/50',
        )}
      >
        <AttachmentPreview
          attachments={attachments}
          onRemove={(id) =>
            setAttachments((prev) => prev.filter((item) => item.id !== id))
          }
        />

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message FRIDAY..."
          aria-label="Message FRIDAY"
          className="max-h-[200px] min-h-[48px] w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED_DOC_EXTENSIONS}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  void handleFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  void handleFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isGenerating}
                  aria-label="Attach file"
                  className="h-8 w-8 rounded-lg"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach document or code file</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={isGenerating}
                  aria-label="Attach image"
                  className="h-8 w-8 rounded-lg"
                >
                  <ImagePlus className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach image</TooltipContent>
            </Tooltip>

            <div className="ml-0.5">
              <ModelSelector disabled={isGenerating} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isGenerating ? (
              <Button
                type="button"
                onClick={onStop}
                variant="secondary"
                size="sm"
                className="h-8 rounded-xl gap-1.5 px-3 font-medium"
                aria-label="Stop generation"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!canSend}
                size="icon"
                className="h-8 w-8 rounded-xl"
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] text-muted-foreground/75">
        FRIDAY communicates directly with your Ollama server. Responses are stored locally in your browser.
      </p>
    </div>
  );
}
