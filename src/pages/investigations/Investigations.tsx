import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ClipboardList, Columns3, List, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input, Textarea } from '@/components/ui/input';
import { Field, Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  useCreateInvestigation,
  useInvestigations,
  useUpdateInvestigationStatus,
} from '@/hooks/useInvestigations';
import { useAssignees } from '@/hooks/useUsers';
import { useTableState } from '@/hooks/useTableState';
import type { Investigation, InvestigationStatus } from '@/types/investigation';
import {
  INVESTIGATION_STATUSES,
  INVESTIGATION_STATUS_LABELS,
  INVESTIGATION_TRANSITIONS,
} from '@/types/investigation';
import { SEVERITIES, type Severity } from '@/types/common';
import { SEVERITY_LABELS } from '@/utils/riskUtils';
import { formatDate, formatDeadline, formatRelative } from '@/utils/dateUtils';
import { initials } from '@/utils/formatting';

/**
 * Investigation / case management.
 *
 * Two views over the same data: a board that mirrors the workflow states, and a
 * table for filtering and export. The board is the default because a case
 * workflow is fundamentally about what is stuck where.
 */
export default function Investigations() {
  const [searchParams] = useSearchParams();
  const [view, setView] = React.useState<'board' | 'table'>('board');
  const [selected, setSelected] = React.useState<Investigation | null>(null);
  const [creating, setCreating] = React.useState(false);

  const table = useTableState({
    defaultSort: { field: 'openedAt', direction: 'desc' },
    filterKeys: ['status', 'severity', 'assignedTo'],
    defaultPageSize: 50,
  });

  const { data, isLoading, isFetching, error, refetch } = useInvestigations(table.queryParams);
  const assignees = useAssignees();
  const rows = data?.items ?? [];

  // Opened from an anomaly or alert with the context already attached.
  React.useEffect(() => {
    if (searchParams.get('anomaly') || searchParams.get('component') || searchParams.get('alert')) {
      setCreating(true);
    }
  }, [searchParams]);

  const filters: FilterDefinition[] = [
    {
      key: 'status',
      label: 'Status',
      options: INVESTIGATION_STATUSES.map((status) => ({
        label: INVESTIGATION_STATUS_LABELS[status],
        value: status,
      })),
    },
    {
      key: 'severity',
      label: 'Severity',
      options: SEVERITIES.map((severity) => ({ label: SEVERITY_LABELS[severity], value: severity })),
    },
    {
      key: 'assignedTo',
      label: 'Assignee',
      options: (assignees.data ?? []).map((user) => ({ label: user.name, value: user.name })),
    },
  ];

  const columns: DataTableColumn<Investigation>[] = [
    {
      id: 'caseId',
      header: 'Case ID',
      sortable: true,
      locked: true,
      width: 'w-36',
      cell: (row) => <span className="ident-sm font-semibold">{row.caseId}</span>,
    },
    {
      id: 'title',
      header: 'Issue',
      sortable: true,
      primary: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{row.title}</p>
          <p className="truncate text-2xs text-muted-foreground">
            {row.componentId ?? '—'} · {row.lotNumber ?? '—'}
          </p>
        </div>
      ),
    },
    {
      id: 'severity',
      header: 'Severity',
      sortable: true,
      width: 'w-28',
      cell: (row) => <StatusBadge kind="severity" value={row.severity} />,
    },
    {
      id: 'assignedTo',
      header: 'Assigned',
      sortable: true,
      width: 'w-40',
      cell: (row) => (
        <span className="flex items-center gap-1.5">
          <span
            className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[0.5625rem] font-semibold text-muted-foreground"
            aria-hidden="true"
          >
            {initials(row.assignedTo)}
          </span>
          <span className="truncate text-xs">{row.assignedTo}</span>
        </span>
      ),
    },
    {
      id: 'dueDate',
      header: 'Due',
      sortable: true,
      width: 'w-32',
      cell: (row) => {
        const deadline = formatDeadline(row.dueDate);
        const closed = row.status === 'closed' || row.status === 'approved';
        return (
          <span
            className={cn(
              'text-xs',
              deadline.overdue && !closed ? 'font-semibold text-critical' : 'text-muted-foreground',
            )}
          >
            {closed ? formatDate(row.dueDate) : deadline.label}
          </span>
        );
      },
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-36',
      cell: (row) => <StatusBadge kind="investigation" value={row.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Investigations"
        subtitle="Case management for critical findings. Every case carries its evidence, root cause and resolution through to managerial approval."
        actions={
          <>
            <Tabs value={view} onValueChange={(value) => setView(value as 'board' | 'table')}>
              <TabsList variant="pill">
                <TabsTrigger value="board">
                  <Columns3 aria-hidden="true" />
                  Board
                </TabsTrigger>
                <TabsTrigger value="table">
                  <List aria-hidden="true" />
                  Table
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" />
              New investigation
            </Button>
          </>
        }
      >
        <FilterBar
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search case, component, lot or assignee…"
          filters={filters}
          values={table.filters}
          onFilterChange={table.setFilter}
          onClear={table.clearFilters}
        />
      </PageHeader>

      {view === 'board' ? (
        <CaseBoard rows={rows} isLoading={isLoading} onSelect={setSelected} onCreate={() => setCreating(true)} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          onRetry={() => void refetch()}
          onRowClick={setSelected}
          pagination={data?.pagination}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
          sort={table.sort}
          onSortChange={table.toggleSort}
          caption="Open and closed investigations with severity, owner and due date."
          emptyTitle="No investigations match these filters"
          emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
        />
      )}

      <CaseDrawer investigation={selected} onOpenChange={(open) => !open && setSelected(null)} />

      <CreateCaseDialog
        open={creating}
        onOpenChange={setCreating}
        prefill={{
          componentId: searchParams.get('component'),
          anomalyId: searchParams.get('anomaly'),
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

const BOARD_COLUMNS: InvestigationStatus[] = [
  'open',
  'investigating',
  'action-required',
  'resolved',
  'approved',
  'closed',
];

function CaseBoard({
  rows,
  isLoading,
  onSelect,
  onCreate,
}: {
  rows: Investigation[];
  isLoading: boolean;
  onSelect: (investigation: Investigation) => void;
  onCreate: () => void;
}) {
  if (isLoading) {
    return (
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {BOARD_COLUMNS.map((status) => (
          <div key={status} className="h-64 rounded-md border border-border bg-card" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="pt-4">
          <EmptyState
            icon={ClipboardList}
            title="No investigations open"
            description="Cases are created from a critical anomaly or alert, or manually when an engineer needs to track a finding to closure."
            action={{ label: 'New investigation', onClick: onCreate }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {BOARD_COLUMNS.map((status) => {
        const cases = rows.filter((row) => row.status === status);

        return (
          <section key={status} className="flex min-w-0 flex-col rounded-md border border-border bg-surface-sunken">
            <header className="flex items-center justify-between gap-2 border-b border-border px-2.5 py-2">
              <h2 className="truncate text-xs font-semibold">{INVESTIGATION_STATUS_LABELS[status]}</h2>
              <Badge variant="muted" size="sm">
                {cases.length}
              </Badge>
            </header>

            <ul className="flex-1 space-y-2 p-2">
              {cases.length === 0 ? (
                <li className="px-1 py-6 text-center text-2xs text-muted-foreground">Nothing here</li>
              ) : (
                cases.map((investigation) => {
                  const deadline = formatDeadline(investigation.dueDate);
                  const closed = investigation.status === 'closed' || investigation.status === 'approved';

                  return (
                    <li key={investigation.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(investigation)}
                        className={cn(
                          'w-full rounded-md border border-border bg-card p-2.5 text-left transition-colors',
                          'hover:border-primary/40 hover:bg-accent/40',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-2xs font-semibold text-muted-foreground">
                            {investigation.caseId}
                          </span>
                          <StatusBadge kind="severity" value={investigation.severity} size="sm" />
                        </div>

                        <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug">
                          {investigation.title}
                        </p>

                        {investigation.componentId ? (
                          <p className="mt-1 truncate font-mono text-2xs text-muted-foreground">
                            {investigation.componentId}
                          </p>
                        ) : null}

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className="flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[0.5rem] font-semibold text-muted-foreground"
                              aria-hidden="true"
                            >
                              {initials(investigation.assignedTo)}
                            </span>
                            <span className="truncate text-2xs text-muted-foreground">
                              {investigation.assignedTo.split(' ')[0]}
                            </span>
                          </span>
                          <span
                            className={cn(
                              'shrink-0 text-2xs',
                              deadline.overdue && !closed
                                ? 'font-semibold text-critical'
                                : 'text-muted-foreground',
                            )}
                          >
                            {closed ? formatDate(investigation.dueDate, 'd MMM') : deadline.label}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CaseDrawer({
  investigation,
  onOpenChange,
}: {
  investigation: Investigation | null;
  onOpenChange: (open: boolean) => void;
}) {
  const update = useUpdateInvestigationStatus();
  const [note, setNote] = React.useState('');
  const [rootCause, setRootCause] = React.useState('');
  const [resolution, setResolution] = React.useState('');

  React.useEffect(() => {
    setNote('');
    setRootCause(investigation?.rootCause ?? '');
    setResolution(investigation?.resolution ?? '');
  }, [investigation]);

  if (!investigation) return null;

  const transitions = INVESTIGATION_TRANSITIONS[investigation.status];
  const deadline = formatDeadline(investigation.dueDate);

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <SheetContent width="w-full sm:max-w-2xl" className="p-0">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge kind="severity" value={investigation.severity} />
            <StatusBadge kind="investigation" value={investigation.status} />
            <span className="font-mono text-2xs text-muted-foreground">{investigation.caseId}</span>
          </div>
          <DialogTitle>{investigation.title}</DialogTitle>
          <DialogDescription>
            Opened by {investigation.openedBy} {formatRelative(investigation.openedAt)} · assigned to{' '}
            {investigation.assignedTo}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <Meta
              label="Component"
              value={
                investigation.componentId ? (
                  <Link
                    to={`/components/${investigation.componentId}`}
                    className="font-mono text-primary hover:underline"
                  >
                    {investigation.componentId}
                  </Link>
                ) : (
                  '—'
                )
              }
            />
            <Meta
              label="Lot"
              value={
                investigation.lotId ? (
                  <Link to={`/lots/${investigation.lotId}`} className="text-primary hover:underline">
                    {investigation.lotNumber}
                  </Link>
                ) : (
                  '—'
                )
              }
            />
            <Meta
              label="Anomaly"
              value={
                investigation.anomalyId ? (
                  <Link
                    to={`/anomalies/${investigation.anomalyId}`}
                    className="font-mono text-primary hover:underline"
                  >
                    {investigation.anomalyId}
                  </Link>
                ) : (
                  '—'
                )
              }
            />
            <Meta
              label="Due"
              value={
                <span className={deadline.overdue ? 'font-semibold text-critical' : undefined}>
                  {formatDate(investigation.dueDate)} · {deadline.label}
                </span>
              }
            />
            <Meta label="Opened" value={formatDate(investigation.openedAt)} />
            <Meta label="Approved by" value={investigation.approvedBy ?? 'Pending'} />
          </dl>

          <Separator />

          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold">Issue</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">{investigation.issue}</p>
          </section>

          <section className="space-y-2">
            <Field label="Root cause" htmlFor="root-cause">
              <Textarea
                id="root-cause"
                value={rootCause}
                onChange={(event) => setRootCause(event.target.value)}
                placeholder="What actually caused this, established by inspection or analysis — not the model's hypothesis."
              />
            </Field>

            <Field label="Resolution" htmlFor="resolution">
              <Textarea
                id="resolution"
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                placeholder="What was done, and what evidence confirms it worked."
              />
            </Field>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold">Activity</h3>
            <ol className="space-y-3">
              {investigation.notes.map((entry) => (
                <li key={entry.id} className="flex gap-2.5">
                  <span
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[0.5625rem] font-semibold text-muted-foreground"
                    aria-hidden="true"
                  >
                    {initials(entry.author)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-2xs">
                      <span className="font-medium text-foreground">{entry.author}</span>
                      <span className="text-muted-foreground">{formatRelative(entry.createdAt)}</span>
                      {entry.statusChange ? (
                        <Badge variant="muted" size="sm">
                          → {INVESTIGATION_STATUS_LABELS[entry.statusChange]}
                        </Badge>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed">{entry.body}</p>
                  </div>
                </li>
              ))}
              {investigation.notes.length === 0 ? (
                <li className="text-xs text-muted-foreground">No activity recorded yet.</li>
              ) : null}
            </ol>

            <Field label="Add a note" htmlFor="case-note">
              <Textarea
                id="case-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What you found, what you tried, what you need from someone else."
              />
            </Field>
          </section>
        </DialogBody>

        <DialogFooter className="sm:justify-between">
          <span className="text-2xs text-muted-foreground">
            {transitions.length === 0
              ? 'This case is closed. Reopen it from the audit trail if new evidence appears.'
              : 'Moving a case records the transition against your account.'}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {transitions.map((next) => (
              <Button
                key={next}
                size="sm"
                variant={next === 'approved' || next === 'resolved' ? 'default' : 'outline'}
                loading={update.isPending}
                onClick={() =>
                  update.mutate({
                    caseId: investigation.caseId,
                    status: next,
                    note: note || undefined,
                    rootCause: rootCause || undefined,
                    resolution: resolution || undefined,
                  })
                }
              >
                {INVESTIGATION_STATUS_LABELS[next]}
              </Button>
            ))}
          </div>
        </DialogFooter>
      </SheetContent>
    </Dialog>
  );
}

function CreateCaseDialog({
  open,
  onOpenChange,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill: { componentId: string | null; anomalyId: string | null };
}) {
  const create = useCreateInvestigation();
  const assignees = useAssignees();

  const [title, setTitle] = React.useState('');
  const [issue, setIssue] = React.useState('');
  const [severity, setSeverity] = React.useState<Severity>('critical');
  const [assignedTo, setAssignedTo] = React.useState('');
  const [dueInDays, setDueInDays] = React.useState('2');

  const submit = async () => {
    await create.mutateAsync({
      title: title || 'Untitled investigation',
      issue,
      severity,
      componentId: prefill.componentId,
      lotId: null,
      anomalyId: prefill.anomalyId,
      assignedTo: assignedTo || (assignees.data?.[0]?.name ?? 'Unassigned'),
      dueDate: new Date(Date.now() + Number(dueInDays) * 86_400_000).toISOString(),
    });
    onOpenChange(false);
    setTitle('');
    setIssue('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="default">
        <DialogHeader>
          <DialogTitle>Open an investigation</DialogTitle>
          <DialogDescription>
            {prefill.anomalyId
              ? `Linked to anomaly ${prefill.anomalyId}${prefill.componentId ? ` on ${prefill.componentId}` : ''}.`
              : 'Track a finding through to root cause and managerial approval.'}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <Field label="Title" htmlFor="case-title" required>
            <Input
              id="case-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Thermal interface degradation on ACM-7400 sensors"
            />
          </Field>

          <Field
            label="Issue"
            htmlFor="case-issue"
            required
            description="State the observation and its evidence, not the conclusion."
          >
            <Textarea id="case-issue" value={issue} onChange={(event) => setIssue(event.target.value)} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="case-severity">Severity</Label>
              <Select value={severity} onValueChange={(value) => setSeverity(value as Severity)}>
                <SelectTrigger id="case-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((entry) => (
                    <SelectItem key={entry} value={entry}>
                      {SEVERITY_LABELS[entry]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="case-assignee">Assign to</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger id="case-assignee">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {(assignees.data ?? []).map((user) => (
                    <SelectItem key={user.id} value={user.name}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="case-due">Due in</Label>
              <Select value={dueInDays} onValueChange={setDueInDays}>
                <SelectTrigger id="case-due">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['1', '2', '3', '5', '7', '14'].map((days) => (
                    <SelectItem key={days} value={days}>
                      {days} {days === '1' ? 'day' : 'days'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={create.isPending} disabled={!title || !issue}>
            Open case
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Meta({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="label-meta">{label}</dt>
      <dd className="truncate text-xs font-medium">{value}</dd>
    </div>
  );
}
