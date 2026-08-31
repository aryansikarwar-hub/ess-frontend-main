import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileBarChart2, FileSpreadsheet, FileText, Plus, Table2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input, Textarea } from '@/components/ui/input';
import { Field, Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDownloadReport, useGenerateReport, useReports } from '@/hooks/useReports';
import { useTableState } from '@/hooks/useTableState';
import type { Report, ReportFormat, ReportType } from '@/types/report';
import {
  REPORT_STATUSES,
  REPORT_TYPES,
  REPORT_TYPE_DESCRIPTIONS,
  REPORT_TYPE_LABELS,
} from '@/types/report';
import { formatBytes, titleCase } from '@/utils/formatting';
import { formatDate, formatRelative, presetToRange } from '@/utils/dateUtils';
import { mockLots } from '@/data/mockLots';
import { cn } from '@/lib/utils';

const FORMAT_ICONS: Record<ReportFormat, typeof FileText> = {
  pdf: FileText,
  xlsx: FileSpreadsheet,
  csv: Table2,
};

export default function Reports() {
  const [searchParams] = useSearchParams();
  const [generatorOpen, setGeneratorOpen] = React.useState(false);

  const table = useTableState({
    defaultSort: { field: 'createdAt', direction: 'desc' },
    filterKeys: ['type', 'status', 'createdBy'],
  });

  const { data, isLoading, isFetching, error, refetch } = useReports(table.queryParams);
  const download = useDownloadReport();

  // A "Create report" link from a lot or a recommendation opens the generator
  // with that scope already selected.
  React.useEffect(() => {
    if (searchParams.get('prefill')) setGeneratorOpen(true);
  }, [searchParams]);

  const filters: FilterDefinition[] = [
    {
      key: 'type',
      label: 'Type',
      options: REPORT_TYPES.map((type) => ({ label: REPORT_TYPE_LABELS[type], value: type })),
    },
    {
      key: 'status',
      label: 'Status',
      options: REPORT_STATUSES.map((status) => ({ label: titleCase(status), value: status })),
    },
  ];

  const columns: DataTableColumn<Report>[] = [
    {
      id: 'reportId',
      header: 'Report ID',
      sortable: true,
      locked: true,
      width: 'w-36',
      cell: (row) => <span className="ident-sm font-semibold">{row.reportId}</span>,
    },
    {
      id: 'name',
      header: 'Report',
      sortable: true,
      primary: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{row.name}</p>
          <p className="truncate text-2xs text-muted-foreground">
            {REPORT_TYPE_LABELS[row.type]} · {formatDate(row.periodFrom)} – {formatDate(row.periodTo)}
          </p>
        </div>
      ),
    },
    {
      id: 'createdBy',
      header: 'Created By',
      sortable: true,
      width: 'w-36',
      cell: (row) => <span className="text-xs">{row.createdBy}</span>,
    },
    {
      id: 'createdAt',
      header: 'Created',
      sortable: true,
      width: 'w-28',
      cell: (row) => <span className="text-xs">{formatRelative(row.createdAt)}</span>,
    },
    {
      id: 'sizeBytes',
      header: 'Size',
      sortable: true,
      numeric: true,
      width: 'w-24',
      hiddenByDefault: true,
      cell: (row) => <span className="text-xs">{formatBytes(row.sizeBytes)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-44',
      cell: (row) => (
        <div className="space-y-1">
          <StatusBadge kind="report" value={row.status} />
          {row.status === 'generating' ? (
            <Progress value={row.progress} size="xs" label={`${row.name} generation progress`} />
          ) : null}
          {row.status === 'failed' && row.errorMessage ? (
            <p className="max-w-[16rem] text-2xs leading-tight text-critical">{row.errorMessage}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      width: 'w-32',
      hideOnMobile: true,
      cell: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="xs"
              variant="outline"
              disabled={row.status !== 'ready'}
              onClick={(event) => event.stopPropagation()}
            >
              <Download aria-hidden="true" />
              Download
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {row.formats.map((format) => {
              const Icon = FORMAT_ICONS[format];
              return (
                <DropdownMenuItem
                  key={format}
                  onSelect={() => download.mutate({ report: row, format })}
                >
                  <Icon aria-hidden="true" />
                  Download {format.toUpperCase()}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        subtitle="Generate and download engineering reports. Every report captures the data as it stood at generation time, so it remains valid evidence after the underlying values change."
        actions={
          <Button size="sm" onClick={() => setGeneratorOpen(true)}>
            <Plus aria-hidden="true" />
            Generate report
          </Button>
        }
      />

      {/* Report types */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {REPORT_TYPES.slice(0, 4).map((type) => (
          <Card key={type} className="p-3">
            <div className="flex items-start gap-2.5">
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded border border-border bg-surface-sunken text-muted-foreground"
                aria-hidden="true"
              >
                <FileBarChart2 className="size-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{REPORT_TYPE_LABELS[type]}</p>
                <p className="mt-0.5 text-2xs leading-relaxed text-muted-foreground">
                  {REPORT_TYPE_DESCRIPTIONS[type]}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <FilterBar
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search report ID, name or author…"
        filters={filters}
        values={table.filters}
        onFilterChange={table.setFilter}
        onClear={table.clearFilters}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={() => void refetch()}
        pagination={data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="Generated reports with their type, author, period and download formats."
        emptyTitle="No reports yet"
        emptyDescription="Generate a lot health, component risk or executive summary report to capture the current state as a shareable artefact."
        emptyAction={{ label: 'Generate report', onClick: () => setGeneratorOpen(true) }}
      />

      <ReportGenerator
        open={generatorOpen}
        onOpenChange={setGeneratorOpen}
        prefillLotId={searchParams.get('prefill')}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function ReportGenerator({
  open,
  onOpenChange,
  prefillLotId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefillLotId: string | null;
}) {
  const generate = useGenerateReport();
  const range = presetToRange('30d');

  const [type, setType] = React.useState<ReportType>('lot-health');
  const [name, setName] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [lotIds, setLotIds] = React.useState<string[]>(prefillLotId ? [prefillLotId] : []);
  const [formats, setFormats] = React.useState<ReportFormat[]>(['pdf']);
  const [options, setOptions] = React.useState({ charts: true, rawData: false, narrative: true });

  React.useEffect(() => {
    if (prefillLotId) setLotIds([prefillLotId]);
  }, [prefillLotId]);

  const toggleFormat = (format: ReportFormat) =>
    setFormats((current) =>
      current.includes(format) ? current.filter((entry) => entry !== format) : [...current, format],
    );

  const submit = async () => {
    await generate.mutateAsync({
      type,
      name: name || `${REPORT_TYPE_LABELS[type]}`,
      periodFrom: range.from,
      periodTo: range.to,
      lotIds,
      includeCharts: options.charts,
      includeRawData: options.rawData,
      includeAiNarrative: options.narrative,
      formats: formats.length > 0 ? formats : ['pdf'],
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Generate a report</DialogTitle>
          <DialogDescription>
            Reports are rendered server-side and appear in the table when generation completes.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="report-type" required>
              Report type
            </Label>
            <Select value={type} onValueChange={(value) => setType(value as ReportType)}>
              <SelectTrigger id="report-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_TYPES.map((entry) => (
                  <SelectItem key={entry} value={entry}>
                    {REPORT_TYPE_LABELS[entry]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{REPORT_TYPE_DESCRIPTIONS[type]}</p>
          </div>

          <Field label="Report name" htmlFor="report-name" description="Leave blank to use the default naming convention.">
            <Input
              id="report-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={REPORT_TYPE_LABELS[type]}
            />
          </Field>

          <div className="space-y-1.5">
            <Label htmlFor="report-scope">Scope</Label>
            <Select
              value={lotIds[0] ?? 'all'}
              onValueChange={(value) => setLotIds(value === 'all' ? [] : [value])}
            >
              <SelectTrigger id="report-scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All lots — platform wide</SelectItem>
                {mockLots.map((lot) => (
                  <SelectItem key={lot.id} value={lot.id}>
                    {lot.lotNumber} — {lot.product}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Include</Label>
            <div className="space-y-1">
              <ToggleRow
                id="opt-charts"
                label="Charts and visualisations"
                checked={options.charts}
                onChange={(checked) => setOptions((current) => ({ ...current, charts: checked }))}
              />
              <ToggleRow
                id="opt-raw"
                label="Raw measurement data"
                description="Adds an appendix with every reading in the period. Substantially increases file size."
                checked={options.rawData}
                onChange={(checked) => setOptions((current) => ({ ...current, rawData: checked }))}
              />
              <ToggleRow
                id="opt-narrative"
                label="AI narrative summary"
                description="Model-written findings and recommendations, clearly attributed and marked for engineering review."
                checked={options.narrative}
                onChange={(checked) => setOptions((current) => ({ ...current, narrative: checked }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Formats</Label>
            <div className="flex flex-wrap gap-1.5">
              {(['pdf', 'xlsx', 'csv'] as ReportFormat[]).map((format) => {
                const Icon = FORMAT_ICONS[format];
                const active = formats.includes(format);
                return (
                  <button
                    key={format}
                    type="button"
                    onClick={() => toggleFormat(format)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-card hover:bg-accent',
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    {format.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Notes for reviewers" htmlFor="report-notes">
            <Textarea
              id="report-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Context for whoever reads this report — the decision it supports, or the deviation it documents."
            />
          </Field>
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={generate.isPending}>
            Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2 rounded-md p-1.5 hover:bg-accent/50">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
        className="mt-0.5"
      />
      <span className="min-w-0">
        <span className="block text-xs font-medium">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-2xs leading-relaxed text-muted-foreground">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
