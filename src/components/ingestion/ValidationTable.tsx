import * as React from 'react';
import { CheckCircle2, Download, Wand2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { SearchInput } from '@/components/common/SearchInput';
import type { ValidationIssue } from '@/types/ingestion';
import { formatInteger } from '@/utils/formatting';

export interface ValidationTableProps {
  issues: ValidationIssue[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  onDownloadReport?: () => void;
  onApplyAutoFixes?: () => void;
  className?: string;
}

/**
 * Row-level validation failures.
 *
 * Every row names the offending value and a concrete fix. "Invalid data on row
 * 18,402" sends someone hunting through a spreadsheet; "voltage_v = 3.284V —
 * strip the unit suffix" is something they can act on without leaving the page.
 */
export function ValidationTable({
  issues,
  isLoading,
  error,
  onDownloadReport,
  onApplyAutoFixes,
  className,
}: ValidationTableProps) {
  const [search, setSearch] = React.useState('');
  const [severityFilter, setSeverityFilter] = React.useState<'all' | 'error' | 'warning'>('all');

  const rows = React.useMemo(() => {
    const all = issues ?? [];
    const needle = search.trim().toLowerCase();

    return all.filter((issue) => {
      if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
      if (!needle) return true;
      return (
        issue.column.toLowerCase().includes(needle) ||
        issue.message.toLowerCase().includes(needle) ||
        issue.value.toLowerCase().includes(needle) ||
        String(issue.row).includes(needle)
      );
    });
  }, [issues, search, severityFilter]);

  const errorCount = (issues ?? []).filter((issue) => issue.severity === 'error').length;
  const warningCount = (issues ?? []).filter((issue) => issue.severity === 'warning').length;
  const autoFixable = (issues ?? []).filter((issue) => issue.autoFixable).length;

  const columns: DataTableColumn<ValidationIssue>[] = [
    {
      id: 'row',
      header: 'Row',
      numeric: true,
      width: 'w-20',
      locked: true,
      cell: (issue) => <span className="ident-sm">{formatInteger(issue.row)}</span>,
    },
    {
      id: 'column',
      header: 'Column',
      width: 'w-32',
      primary: true,
      cell: (issue) => <span className="ident-sm">{issue.column}</span>,
    },
    {
      id: 'value',
      header: 'Value',
      width: 'w-32',
      cell: (issue) => (
        <span className="font-mono text-xs text-critical">
          {issue.value === '' ? <span className="italic text-muted-foreground">empty</span> : issue.value}
        </span>
      ),
    },
    {
      id: 'severity',
      header: 'Severity',
      width: 'w-24',
      cell: (issue) => (
        <Badge variant={issue.severity === 'error' ? 'critical' : 'warning'} size="sm">
          {issue.severity === 'error' ? 'Error' : 'Warning'}
        </Badge>
      ),
    },
    {
      id: 'message',
      header: 'Error',
      cell: (issue) => (
        <span className="text-xs">
          {issue.message}
          <span className="ml-1.5 font-mono text-2xs text-muted-foreground">{issue.rule}</span>
        </span>
      ),
    },
    {
      id: 'suggestedFix',
      header: 'Suggested Fix',
      cell: (issue) => (
        <span className="flex items-start gap-1.5 text-xs text-muted-foreground">
          {issue.autoFixable ? (
            <Wand2 className="mt-px size-3 shrink-0 text-primary" aria-hidden="true" />
          ) : null}
          {issue.suggestedFix}
        </span>
      ),
    },
  ];

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search rows, columns or messages…"
          label="Search validation issues"
          className="sm:max-w-xs"
        />

        <div className="flex flex-1 flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${(issues ?? []).length})` },
              { id: 'error', label: `Errors (${errorCount})` },
              { id: 'warning', label: `Warnings (${warningCount})` },
            ] as const
          ).map((option) => (
            <Button
              key={option.id}
              size="sm"
              variant={severityFilter === option.id ? 'secondary' : 'ghost'}
              onClick={() => setSeverityFilter(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onApplyAutoFixes && autoFixable > 0 ? (
            <Button size="sm" variant="outline" onClick={onApplyAutoFixes}>
              <Wand2 aria-hidden="true" />
              Apply {autoFixable} auto-fixes
            </Button>
          ) : null}
          {onDownloadReport ? (
            <Button size="sm" variant="outline" onClick={onDownloadReport}>
              <Download aria-hidden="true" />
              Error report
            </Button>
          ) : null}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(issue) => issue.id}
        isLoading={isLoading}
        error={error}
        columnControl={false}
        caption="Validation issues found during ingestion, with the offending value and a suggested correction."
        emptyTitle={errorCount + warningCount === 0 ? 'Validation passed' : 'No matching issues'}
        emptyDescription={
          errorCount + warningCount === 0
            ? 'Every row satisfied the schema, unit and specification-window checks.'
            : 'No issues match the current search or severity filter.'
        }
      />

      {rows.length > 0 && errorCount === 0 ? (
        <p className="flex items-center gap-1.5 text-xs text-healthy">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          No blocking errors — these warnings will not stop processing.
        </p>
      ) : null}
    </div>
  );
}
