import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, CheckCircle2, CircleDot, TriangleAlert } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { ExportMenu } from '@/components/common/ExportMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AreaChart } from '@/components/charts/AreaChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { AnomalyDrawer } from './AnomalyDrawer';
import { useAnomalies, useAnomalyStats } from '@/hooks/useAnomalies';
import { useTableState } from '@/hooks/useTableState';
import type { Anomaly } from '@/types/anomaly';
import { ANOMALY_MODELS, ANOMALY_STATUSES } from '@/types/anomaly';
import { SEVERITIES } from '@/types/common';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { SEVERITY_LABELS } from '@/utils/riskUtils';
import { formatDate, formatRelative, formatHours } from '@/utils/dateUtils';
import { formatPercent, titleCase } from '@/utils/formatting';
import { mockLots } from '@/data/mockLots';
import { cn } from '@/lib/utils';

export default function Anomalies() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selected, setSelected] = React.useState<string | null>(null);

  const componentFilter = searchParams.get('component');

  const table = useTableState({
    defaultSort: { field: 'detectedAt', direction: 'desc' },
    filterKeys: ['severity', 'status', 'model', 'lotNumber'],
    defaultPageSize: 25,
  });

  const params = componentFilter
    ? { ...table.queryParams, search: componentFilter }
    : table.queryParams;

  const { data, isLoading, isFetching, error, refetch } = useAnomalies(params);
  const stats = useAnomalyStats();

  const filters: FilterDefinition[] = [
    {
      key: 'severity',
      label: 'Severity',
      options: SEVERITIES.map((severity) => ({ label: SEVERITY_LABELS[severity], value: severity })),
    },
    {
      key: 'status',
      label: 'Status',
      options: ANOMALY_STATUSES.map((status) => ({ label: titleCase(status), value: status })),
    },
    {
      key: 'model',
      label: 'Model',
      options: ANOMALY_MODELS.map((model) => ({ label: model, value: model })),
    },
    {
      key: 'lotNumber',
      label: 'Lot',
      options: mockLots.map((lot) => ({ label: lot.lotNumber, value: lot.lotNumber })),
    },
  ];

  const columns: DataTableColumn<Anomaly>[] = [
    {
      id: 'anomalyId',
      header: 'Anomaly ID',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-40',
      cell: (row) => <span className="ident-sm font-semibold">{row.anomalyId}</span>,
    },
    {
      id: 'componentId',
      header: 'Component',
      sortable: true,
      width: 'w-40',
      cell: (row) => (
        <div className="min-w-0">
          <p className="ident-sm truncate">{row.componentId}</p>
          <p className="truncate text-2xs text-muted-foreground">{row.componentType}</p>
        </div>
      ),
    },
    {
      id: 'lotNumber',
      header: 'Lot',
      sortable: true,
      width: 'w-32',
      cell: (row) => <span className="ident-sm">{row.lotNumber}</span>,
    },
    {
      id: 'model',
      header: 'Model',
      sortable: true,
      width: 'w-44',
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs">{row.model}</p>
          <p className="truncate font-mono text-2xs text-muted-foreground">{row.modelVersion}</p>
        </div>
      ),
    },
    {
      id: 'channel',
      header: 'Channel',
      width: 'w-28',
      hiddenByDefault: true,
      cell: (row) => <span className="text-xs">{MEASUREMENT_CATALOG[row.channel].label}</span>,
    },
    {
      id: 'score',
      header: 'Score',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (row) => (
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              'font-semibold tabular-nums',
              row.score >= row.threshold ? 'text-critical' : 'text-muted-foreground',
            )}
          >
            {row.score.toFixed(2)}
          </span>
          <span className="hidden w-10 sm:block">
            <Progress
              value={row.score * 100}
              size="xs"
              intent={row.score >= 0.85 ? 'critical' : row.score >= 0.68 ? 'warning' : 'primary'}
            />
          </span>
        </span>
      ),
    },
    {
      id: 'detectedAt',
      header: 'Detected',
      sortable: true,
      width: 'w-32',
      cell: (row) => (
        <span className="text-xs" title={formatDate(row.detectedAt, 'dd MMM yyyy HH:mm')}>
          {formatRelative(row.detectedAt)}
        </span>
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
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-36',
      cell: (row) => (
        <span className="flex items-center gap-1.5">
          <StatusBadge kind="anomaly" value={row.status} />
          {row.investigationId ? (
            <Badge variant="outline" size="sm" title={`Investigation ${row.investigationId}`}>
              case
            </Badge>
          ) : null}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Anomaly Detection"
        subtitle="Detections from three independent models — isolation forest, local outlier factor and autoencoder — across every monitored channel."
        actions={
          <ExportMenu
            rows={(data?.items ?? []) as unknown as Record<string, unknown>[]}
            fileName="ess-anomalies"
            columns={[
              { key: 'anomalyId', header: 'Anomaly ID' },
              { key: 'componentId', header: 'Component' },
              { key: 'componentType', header: 'Component Type' },
              { key: 'lotNumber', header: 'Lot' },
              { key: 'model', header: 'Model' },
              { key: 'modelVersion', header: 'Model Version' },
              { key: 'channel', header: 'Channel' },
              { key: 'score', header: 'Score' },
              { key: 'threshold', header: 'Threshold' },
              { key: 'severity', header: 'Severity' },
              { key: 'status', header: 'Status' },
              { key: 'detectedAt', header: 'Detected At' },
              { key: 'assignedTo', header: 'Assigned To' },
            ]}
          />
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Total anomalies"
          value={stats.data?.total ?? 0}
          icon={Activity}
          context={`False positive rate ${formatPercent(stats.data?.falsePositiveRate ?? 0, { fraction: true, precision: 1 })}`}
        />
        <MetricCard
          label="Critical"
          value={stats.data?.critical ?? 0}
          icon={TriangleAlert}
          intent="critical"
          context="Score at or above 0.85"
        />
        <MetricCard
          label="New"
          value={stats.data?.new ?? 0}
          icon={CircleDot}
          intent="warning"
          context="Awaiting triage"
        />
        <MetricCard
          label="Resolved"
          value={stats.data?.resolved ?? 0}
          icon={CheckCircle2}
          intent="healthy"
          context={`Mean time to resolve ${formatHours(stats.data?.meanTimeToResolveHours ?? null)}`}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Detection trend</CardTitle>
            <p className="text-xs text-muted-foreground">
              Total detections against critical detections and resolutions, last 30 days
            </p>
          </CardHeader>
          <CardContent>
            <AreaChart
              data={stats.data?.trend ?? []}
              xKey="date"
              height={220}
              isLoading={stats.isLoading}
              xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
              labelFormatter={(value) => formatDate(String(value), 'EEEE d MMM')}
              series={[
                { key: 'total', label: 'Total', color: CHART_COLORS.primary },
                { key: 'critical', label: 'Critical', color: CHART_COLORS.critical },
                { key: 'resolved', label: 'Resolved', color: CHART_COLORS.healthy },
              ]}
              description="Daily anomaly detections, critical detections and resolutions over the last thirty days."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Model performance</CardTitle>
            <p className="text-xs text-muted-foreground">
              Detections and precision by detector over the same period
            </p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {(stats.data?.byModel ?? []).map((entry) => (
                <li key={entry.model}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-medium">{entry.model}</span>
                    <span className="shrink-0 text-xs tabular-nums">
                      {entry.count}
                      <span className="ml-1.5 text-muted-foreground">
                        {formatPercent(entry.precision, { fraction: true, precision: 1 })} precision
                      </span>
                    </span>
                  </div>
                  <Progress
                    value={entry.precision * 100}
                    size="sm"
                    className="mt-1.5"
                    intent={entry.precision >= 0.9 ? 'healthy' : 'warning'}
                    label={`${entry.model} precision`}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-2xs leading-relaxed text-muted-foreground">
              Precision here is the share of detections not later marked as false positives by an engineer.
              A detector whose precision falls below 0.85 is a candidate for re-tuning.
            </p>
          </CardContent>
        </Card>
      </div>

      <FilterBar
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search anomaly, component, lot or model…"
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
        onRowClick={(row) => setSelected(row.anomalyId)}
        pagination={data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="Detected anomalies with their model, score, severity and triage status."
        emptyTitle="No anomalies match these filters"
        emptyDescription="Nothing has exceeded a detection threshold under the current filters. Try widening the severity or model selection."
        emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
      />

      <AnomalyDrawer
        anomalyId={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onOpenFullPage={(id) => navigate(`/anomalies/${id}`)}
      />
    </div>
  );
}
