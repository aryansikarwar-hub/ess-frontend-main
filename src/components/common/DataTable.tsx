import * as React from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Columns3, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaginationMeta, SortState } from '@/types/common';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatInteger } from '@/utils/formatting';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { TableSkeleton } from './SkeletonLoader';

export interface DataTableColumn<T> {
  /** Matches the field the backend sorts on when `sortable` is set. */
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  sortable?: boolean;
  numeric?: boolean;
  /** Fixed width, e.g. 'w-32'. Prevents columns jumping between pages. */
  width?: string;
  /** Hidden by default; the user can reveal it from the columns menu. */
  hiddenByDefault?: boolean;
  /** Never hideable — the identifier column. */
  locked?: boolean;
  /** Rendered as the card title on mobile. Exactly one column should set it. */
  primary?: boolean;
  /** Omit from the mobile card layout entirely. */
  hideOnMobile?: boolean;
  headerClassName?: string;
  cellClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  isLoading?: boolean;
  isFetching?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  /** Accessible summary of the table's purpose. */
  caption: string;
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  sort?: SortState;
  onSortChange?: (field: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  /** Right-aligned toolbar slot rendered above the table. */
  toolbar?: React.ReactNode;
  /** Show the column visibility menu. */
  columnControl?: boolean;
  /** Stack into cards below `md`. Off for tables that must stay tabular. */
  responsiveCards?: boolean;
  className?: string;
}

const PAGE_SIZES = [10, 25, 50, 100];

/**
 * The table used by Lots, Components, Anomalies, Alerts, Reports, Users and
 * Audit.
 *
 * Four behaviours are centralised here so no screen has to reimplement them:
 * loading / empty / error states that never leave a blank panel; sorting that
 * announces its direction to assistive tech; column visibility; and a mobile
 * card fallback, because a 10-column table on a 390px phone is unusable no
 * matter how well it scrolls.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  isFetching,
  error,
  onRetry,
  onRowClick,
  caption,
  pagination,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  emptyTitle = 'No results',
  emptyDescription = 'No records match the current filters. Try widening the date range or clearing a filter.',
  emptyAction,
  toolbar,
  columnControl = true,
  responsiveCards = true,
  className,
}: DataTableProps<T>) {
  const [hidden, setHidden] = React.useState<Set<string>>(
    () => new Set(columns.filter((column) => column.hiddenByDefault).map((column) => column.id)),
  );

  const visibleColumns = React.useMemo(
    () => columns.filter((column) => !hidden.has(column.id)),
    [columns, hidden],
  );

  const toggleColumn = (id: string) => {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const primaryColumn = columns.find((column) => column.primary) ?? columns[0];

  /* ---------------------------------------------------------------------- */

  if (error) {
    return (
      <div className={cn('rounded-md border border-border bg-card', className)}>
        <ErrorState error={error} onRetry={onRetry} />
      </div>
    );
  }

  const showSkeleton = isLoading && !rows;
  const isEmpty = !showSkeleton && (!rows || rows.length === 0);

  return (
    <div className={cn('space-y-2', className)}>
      {(toolbar || columnControl) && (
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">{toolbar}</div>
          {columnControl ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Columns3 aria-hidden="true" />
                  <span className="hidden sm:inline">Columns</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {columns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={!hidden.has(column.id)}
                    disabled={column.locked}
                    onCheckedChange={() => toggleColumn(column.id)}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {column.header}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      )}

      <div
        className={cn(
          'relative overflow-hidden rounded-md border border-border bg-card',
          isFetching && !showSkeleton && 'opacity-[0.72] transition-opacity',
        )}
      >
        {/* Desktop / tablet: a real table. */}
        <div className={cn(responsiveCards && 'hidden md:block')}>
          {showSkeleton ? (
            <TableSkeleton columns={Math.min(visibleColumns.length, 8)} />
          ) : isEmpty ? (
            <EmptyState
              icon={Inbox}
              title={emptyTitle}
              description={emptyDescription}
              action={emptyAction}
            />
          ) : (
            <Table>
              <caption className="sr-only">{caption}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {visibleColumns.map((column) => {
                    const active = sort?.field === column.id;
                    const direction = active ? sort?.direction : undefined;

                    return (
                      <TableHead
                        key={column.id}
                        numeric={column.numeric}
                        className={cn(column.width, column.headerClassName)}
                        aria-sort={
                          active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined
                        }
                      >
                        {column.sortable && onSortChange ? (
                          <button
                            type="button"
                            onClick={() => onSortChange(column.id)}
                            className={cn(
                              'group -mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 uppercase',
                              'transition-colors hover:text-foreground focus-visible:outline-none',
                              'focus-visible:ring-2 focus-visible:ring-ring',
                              column.numeric && 'flex-row-reverse',
                              active && 'text-foreground',
                            )}
                          >
                            {column.header}
                            {active ? (
                              direction === 'asc' ? (
                                <ArrowUp className="size-3" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="size-3" aria-hidden="true" />
                              )
                            ) : (
                              <ChevronsUpDown
                                className="size-3 opacity-0 transition-opacity group-hover:opacity-50"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          column.header
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>

              <TableBody>
                {(rows ?? []).map((row) => (
                  <TableRow
                    key={rowKey(row)}
                    interactive={Boolean(onRowClick)}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                  >
                    {visibleColumns.map((column) => (
                      <TableCell
                        key={column.id}
                        numeric={column.numeric}
                        className={cn(column.width, column.cellClassName)}
                      >
                        {column.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Mobile: one card per record. */}
        {responsiveCards ? (
          <div className="md:hidden">
            {showSkeleton ? (
              <TableSkeleton rows={4} columns={3} />
            ) : isEmpty ? (
              <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} size="sm" />
            ) : (
              <ul className="divide-y divide-border">
                {(rows ?? []).map((row) => (
                  <li key={rowKey(row)}>
                    <div
                      role={onRowClick ? 'button' : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      onKeyDown={
                        onRowClick
                          ? (event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                onRowClick(row);
                              }
                            }
                          : undefined
                      }
                      className={cn('space-y-2 p-3', onRowClick && 'cursor-pointer active:bg-accent/60')}
                    >
                      {primaryColumn ? (
                        <div className="text-sm font-semibold">{primaryColumn.cell(row)}</div>
                      ) : null}
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                        {visibleColumns
                          .filter(
                            (column) => column.id !== primaryColumn?.id && !column.hideOnMobile,
                          )
                          .map((column) => (
                            <div key={column.id} className="min-w-0">
                              <dt className="label-meta">{column.header}</dt>
                              <dd className="truncate text-xs">{column.cell(row)}</dd>
                            </div>
                          ))}
                      </dl>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      {pagination && !isEmpty ? (
        <Pagination
          pagination={pagination}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export function Pagination({
  pagination,
  onPageChange,
  onPageSizeChange,
}: {
  pagination: PaginationMeta;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}) {
  const { page, pageSize, total, totalPages } = pagination;
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-2 px-0.5 sm:flex-row"
    >
      <p className="text-xs text-muted-foreground" aria-live="polite">
        Showing <span className="font-medium text-foreground tabular-nums">{formatInteger(first)}</span>–
        <span className="font-medium text-foreground tabular-nums">{formatInteger(last)}</span> of{' '}
        <span className="font-medium text-foreground tabular-nums">{formatInteger(total)}</span>
      </p>

      <div className="flex items-center gap-3">
        {onPageSizeChange ? (
          <div className="flex items-center gap-1.5">
            <label htmlFor="page-size" className="text-xs text-muted-foreground">
              Rows
            </label>
            <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
              <SelectTrigger id="page-size" size="sm" className="h-8 w-[4.5rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page <= 1}
            onClick={() => onPageChange?.(page - 1)}
          >
            <ChevronLeft aria-hidden="true" />
            <span className="sr-only">Previous page</span>
          </Button>
          <span className="min-w-[5.5rem] text-center text-xs tabular-nums text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange?.(page + 1)}
          >
            <ChevronRight aria-hidden="true" />
            <span className="sr-only">Next page</span>
          </Button>
        </div>
      </div>
    </nav>
  );
}
