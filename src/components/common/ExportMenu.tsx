import { Braces, Download, FileSpreadsheet, FileText, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/stores/notificationStore';
import { exportCsv, exportJson, timestampedFileName, type ExportColumn } from '@/utils/exportUtils';

export interface ExportMenuProps<T extends Record<string, unknown>> {
  rows: T[];
  columns: ExportColumn<T>[];
  /** Used as the file name stem; a date is appended automatically. */
  fileName: string;
  /** Server-rendered formats, offered only when a handler is supplied. */
  onServerExport?: (format: 'pdf' | 'xlsx') => void;
  disabled?: boolean;
  size?: 'sm' | 'default';
  label?: string;
}

/**
 * Export control.
 *
 * CSV and JSON are produced in the browser from exactly the rows currently on
 * screen — the user's filters and sort are preserved, which is the whole point.
 * PDF and XLSX need server-side rendering and are only shown where a handler
 * exists, rather than being offered and then failing.
 */
export function ExportMenu<T extends Record<string, unknown>>({
  rows,
  columns,
  fileName,
  onServerExport,
  disabled,
  size = 'sm',
  label = 'Export',
}: ExportMenuProps<T>) {
  const empty = rows.length === 0;

  const handleCsv = () => {
    exportCsv(rows, columns, timestampedFileName(fileName));
    toast.success('Export ready', `${rows.length} rows written to CSV.`);
  };

  const handleJson = () => {
    exportJson(rows, timestampedFileName(fileName));
    toast.success('Export ready', `${rows.length} rows written to JSON.`);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size} disabled={disabled || empty}>
          <Download aria-hidden="true" />
          {label}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Current view — {rows.length} rows</DropdownMenuLabel>
        <DropdownMenuItem onSelect={handleCsv}>
          <Table2 aria-hidden="true" />
          Download CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleJson}>
          <Braces aria-hidden="true" />
          Download JSON
        </DropdownMenuItem>

        {onServerExport ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Full report</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onServerExport('xlsx')}>
              <FileSpreadsheet aria-hidden="true" />
              Generate Excel
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onServerExport('pdf')}>
              <FileText aria-hidden="true" />
              Generate PDF
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
