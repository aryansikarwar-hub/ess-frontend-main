import * as React from 'react';
import { FileJson, FileSpreadsheet, FileText, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { formatBytes } from '@/utils/formatting';
import { toast } from '@/stores/notificationStore';

const ACCEPTED_EXTENSIONS = ['.csv', '.xlsx', '.xls', '.json'] as const;
const ACCEPT_ATTRIBUTE = '.csv,.xlsx,.xls,.json,text/csv,application/json';
const MAX_SIZE_MB = 512;

export interface FileUploaderProps {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
}

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index === -1 ? '' : name.slice(index).toLowerCase();
}

/**
 * Drag-and-drop upload target.
 *
 * Deliberately also a real, focusable button wrapping a real `<input
 * type="file">` — a drop zone alone is unusable by keyboard, and an operator
 * working from a bench terminal often has no mouse to hand.
 *
 * Files are validated client-side for extension and size before any transfer
 * starts, so a 900 MB mistake fails in a millisecond instead of two minutes.
 */
export function FileUploader({ onFiles, disabled, className }: FileUploaderProps) {
  const [dragging, setDragging] = React.useState(false);
  const [rejected, setRejected] = React.useState<{ name: string; reason: string }[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  // Nested elements fire dragleave; a counter keeps the state from flickering.
  const dragDepth = React.useRef(0);

  const accept = React.useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;

      const accepted: File[] = [];
      const problems: { name: string; reason: string }[] = [];

      Array.from(fileList).forEach((file) => {
        const extension = extensionOf(file.name);
        if (!ACCEPTED_EXTENSIONS.includes(extension as (typeof ACCEPTED_EXTENSIONS)[number])) {
          problems.push({ name: file.name, reason: `${extension || 'Unknown type'} is not supported` });
          return;
        }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          problems.push({ name: file.name, reason: `${formatBytes(file.size)} exceeds the ${MAX_SIZE_MB} MB limit` });
          return;
        }
        accepted.push(file);
      });

      setRejected(problems);
      if (problems.length > 0) {
        toast.error(
          `${problems.length} file${problems.length === 1 ? '' : 's'} rejected`,
          problems[0]?.reason,
        );
      }
      if (accepted.length > 0) onFiles(accepted);
    },
    [onFiles],
  );

  return (
    <div className={className}>
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          if (!disabled) setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (!disabled) accept(event.dataTransfer.files);
        }}
        className={cn(
          /* Compact horizontal band rather than a full-height drop target.
             A dropzone is one control; giving it a third of the page pushed the
             upload history — the thing an engineer actually reads on this
             screen — below the fold. It still accepts a drop anywhere inside. */
          'rounded-md border border-dashed p-3.5 transition-colors',
          dragging ? 'border-primary bg-primary-soft' : 'border-border-strong bg-surface-sunken',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            accept(event.target.files);
            // Reset so selecting the same file twice still fires a change.
            event.target.value = '';
          }}
          id="ess-file-input"
        />

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-sm border transition-colors',
              dragging ? 'border-primary/40 bg-card text-primary' : 'border-border bg-card text-muted-foreground',
            )}
            aria-hidden="true"
          >
            <Upload className="size-4" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {dragging ? 'Drop to upload' : 'Drag ESS measurement files here'}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              CSV, Excel or JSON · up to {MAX_SIZE_MB} MB per file
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
        </div>

        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-2.5 text-2xs text-muted-foreground">
          <li className="flex items-center gap-1">
            <FileText className="size-3.5" aria-hidden="true" />
            .csv
          </li>
          <li className="flex items-center gap-1">
            <FileSpreadsheet className="size-3.5" aria-hidden="true" />
            .xlsx / .xls
          </li>
          <li className="flex items-center gap-1">
            <FileJson className="size-3.5" aria-hidden="true" />
            .json
          </li>
        </ul>
      </div>

      {rejected.length > 0 ? (
        <ul className="mt-2 space-y-1" role="alert">
          {rejected.map((entry) => (
            <li
              key={entry.name}
              className="flex items-center gap-2 rounded-md border border-critical/25 bg-critical-soft px-2.5 py-1.5 text-xs"
            >
              <X className="size-3.5 shrink-0 text-critical" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{entry.name}</span>
                <span className="text-muted-foreground"> — {entry.reason}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
