import { FileText, X } from 'lucide-react';
import type { Attachment } from '@/types/chat';
import { formatBytes } from '@/utils/dateGroups';

interface AttachmentPreviewProps {
  attachments: Attachment[];
  onRemove: (id: string) => void;
}

export function AttachmentPreview({ attachments, onRemove }: AttachmentPreviewProps) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
      {attachments.map((item) => (
        <div
          key={item.id}
          className="group relative flex items-center gap-2 rounded-xl border border-border bg-background/80 p-1.5 pr-7 text-xs"
        >
          {item.type === 'image' && item.dataUrl ? (
            <img
              src={item.dataUrl}
              alt={item.name}
              className="h-10 w-10 rounded-lg object-cover border border-border"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="h-4 w-4" />
            </div>
          )}

          <div className="max-w-[140px]">
            <p className="truncate font-medium text-foreground">{item.name}</p>
            <p className="text-[10px] text-muted-foreground">{formatBytes(item.size)}</p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-surface text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
            aria-label={`Remove ${item.name}`}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
