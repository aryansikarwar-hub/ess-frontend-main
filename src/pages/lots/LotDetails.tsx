import * as React from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Download } from 'lucide-react';
import { PageHeader, MetaItem, MetaStrip } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabCount } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { HealthScore } from '@/components/common/HealthScore';
import { MetricCard } from '@/components/common/MetricCard';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { PageSkeleton, CardSkeleton } from '@/components/common/SkeletonLoader';
import { EmptyState } from '@/components/common/EmptyState';
import { LineChart } from '@/components/charts/LineChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { RiskMatrix } from '@/components/risk/RiskMatrix';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import { useLot, useLotSummary, useLotTimeline } from '@/hooks/useLots';
import { useComponentsForLot, useMeasurementSeries } from '@/hooks/useComponents';
import { useAnomalies } from '@/hooks/useAnomalies';
import { useRiskOverview } from '@/hooks/useRisk';
import { useTableState } from '@/hooks/useTableState';
import type { EssComponent } from '@/types/component';
import type { Anomaly } from '@/types/anomaly';
import type { MeasurementType } from '@/types/measurement';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { formatDate, formatDateTime, formatRelative } from '@/utils/dateUtils';
import { formatInteger, formatPercent } from '@/utils/formatting';
import { cn } from '@/lib/utils';

const CHART_CHANNELS: MeasurementType[] = ['temperature', 'voltage', 'vibration', 'pressure', 'humidity'];

export default function LotDetails() {
  const { lotId = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') ?? 'overview';
  const setTab = (tab: string) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('tab', tab);
      return next;
    });

  const lot = useLot(lotId);
  const summary = useLotSummary(lotId);
  const timeline = useLotTimeline(lotId);
  const componentTable = useTableState({ defaultSort: { field: 'riskScore', direction: 'desc' }, syncToUrl: false });
  const components = useComponentsForLot(lotId, componentTable.queryParams);
  const anomalies = useAnomalies({ pageSize: 50, filters: { lotId: [lotId] } });
  const risk = useRiskOverview();

  if (lot.isLoading) return <PageSkeleton />;
  if (lot.isError || !lot.data) {
    return <ErrorState error={lot.error} onRetry={() => void lot.refetch()} />;
  }

  const record = lot.data;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/lots')} className="-ml-2">
        <ArrowLeft aria-hidden="true" />
        All lots
      </Button>

      <PageHeader
        title={record.lotNumber}
        subtitle={`${record.product} · ${record.productCode} · Batch ${record.batch}`}
        meta={
          <>
            <StatusBadge kind="health" value={record.status} />
            <StatusBadge kind="test" value={record.testStatus} />
            <RiskBadge level={record.riskLevel} score={record.riskScore} showScore />
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download aria-hidden="true" />
              Export lot data
            </Button>
            <Button size="sm" asChild>
              <Link to={`/reports?prefill=${record.id}`}>
                <ClipboardList aria-hidden="true" />
                Generate report
              </Link>
            </Button>
          </>
        }
      >
        <MetaStrip>
          <MetaItem label="Customer" value={record.customer} />
          <MetaItem label="Programme" value={record.programme} />
          <MetaItem label="ESS Profile" value={record.essProfile} />
          <MetaItem label="Chamber" value={record.chamberId} />
          <MetaItem label="Test date" value={formatDate(record.testDate)} />
          <MetaItem
            label="Cycles"
            value={`${formatInteger(record.cyclesCompleted)} / ${formatInteger(record.cyclesPlanned)}`}
          />
          <MetaItem label="Owner" value={record.owner} />
        </MetaStrip>
      </PageHeader>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-4 p-3.5">
          <HealthScore value={record.healthScore} size="default" />
          <div className="min-w-0">
            <p className="label-meta">Health Score</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {summary.data ? `${summary.data.componentsHealthy} components healthy` : '—'}
            </p>
          </div>
        </Card>

        <MetricCard
          label="Risk Score"
          value={record.riskScore}
          intent={record.riskLevel === 'critical' || record.riskLevel === 'high' ? 'critical' : 'warning'}
          context={summary.data ? `${summary.data.componentsAtRisk} components at risk` : undefined}
          help="Population risk for this lot, aggregated from its component scores."
        />

        <MetricCard
          label="Anomalies"
          value={formatInteger(record.anomalyCount)}
          intent={record.criticalAnomalyCount > 0 ? 'critical' : 'neutral'}
          context={`${record.criticalAnomalyCount} critical · ${summary.data?.openAnomalyCount ?? 0} open`}
        />

        <Card className="p-3.5">
          <ConfidenceIndicator value={record.predictionConfidence} />
          <p className="mt-2 text-xs text-muted-foreground">
            Data completeness {summary.data ? formatPercent(summary.data.dataCompleteness, { precision: 1 }) : '—'}
          </p>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="components">
            Components
            <TabCount>{formatInteger(record.componentCount)}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="measurements">Measurements</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
          <TabsTrigger value="anomalies">
            Anomalies
            <TabCount>{formatInteger(record.anomalyCount)}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        {/* Overview ------------------------------------------------------- */}
        <TabsContent value="overview" className="mt-4 space-y-3">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Card>
              <CardHeader>
                <CardTitle>Screening timeline</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Stages completed for {record.lotNumber}, newest at the bottom.
                </p>
              </CardHeader>
              <CardContent>
                {timeline.isLoading ? (
                  <CardSkeleton lines={5} />
                ) : (
                  <ol className="space-y-0">
                    {(timeline.data ?? []).map((entry, index, all) => (
                      <li key={entry.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={cn(
                              'mt-0.5 size-2.5 shrink-0 rounded-full border-2',
                              entry.status === 'completed' && 'border-healthy bg-healthy',
                              entry.status === 'active' && 'border-primary bg-primary',
                              entry.status === 'pending' && 'border-border bg-card',
                              entry.status === 'failed' && 'border-critical bg-critical',
                            )}
                            aria-hidden="true"
                          />
                          {index < all.length - 1 ? (
                            <span
                              className={cn(
                                'w-0.5 flex-1',
                                entry.status === 'completed' ? 'bg-healthy' : 'bg-border',
                              )}
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                        <div className={cn('min-w-0 flex-1', index < all.length - 1 && 'pb-4')}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p
                              className={cn(
                                'text-sm',
                                entry.status === 'pending' ? 'text-muted-foreground' : 'font-medium',
                              )}
                            >
                              {entry.stage}
                            </p>
                            <time className="shrink-0 text-2xs text-muted-foreground" dateTime={entry.timestamp}>
                              {entry.status === 'pending' ? 'Pending' : formatRelative(entry.timestamp)}
                            </time>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{entry.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            <ChannelChart lotId={lotId} components={components.data?.items ?? []} />
          </div>
        </TabsContent>

        {/* Components ----------------------------------------------------- */}
        <TabsContent value="components" className="mt-4">
          <LotComponentsTable
            lotId={lotId}
            table={componentTable}
            query={components}
            onOpen={(component) => navigate(`/components/${component.componentId}`)}
          />
        </TabsContent>

        {/* Measurements --------------------------------------------------- */}
        <TabsContent value="measurements" className="mt-4 space-y-3">
          <ChannelChart lotId={lotId} components={components.data?.items ?? []} showAllChannels />
        </TabsContent>

        {/* Predictions ---------------------------------------------------- */}
        <TabsContent value="predictions" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Component forecasts in this lot</CardTitle>
              <p className="text-xs text-muted-foreground">
                Ranked by failure probability across the 168-hour horizon.
              </p>
            </CardHeader>
            <CardContent>
              {components.isLoading ? (
                <CardSkeleton lines={5} />
              ) : (
                <ul className="divide-y divide-border">
                  {(components.data?.items ?? [])
                    .filter((component) => component.riskLevel === 'high' || component.riskLevel === 'critical')
                    .slice(0, 8)
                    .map((component) => (
                      <li key={component.id} className="flex items-center gap-3 py-2.5">
                        <Link
                          to={`/components/${component.componentId}`}
                          className="min-w-0 flex-1 font-mono text-xs font-medium hover:text-primary hover:underline"
                        >
                          {component.componentId}
                          <span className="ml-2 font-sans text-2xs text-muted-foreground">{component.type}</span>
                        </Link>
                        <span className="shrink-0 text-xs tabular-nums">
                          {formatPercent(component.failureProbability, { fraction: true })} failure
                        </span>
                        <span className="hidden shrink-0 text-2xs text-muted-foreground sm:inline">
                          {component.failureWindow ?? '—'}
                        </span>
                        <RiskBadge level={component.riskLevel} className="shrink-0" />
                      </li>
                    ))}
                  {(components.data?.items ?? []).every(
                    (component) => component.riskLevel === 'low' || component.riskLevel === 'medium',
                  ) ? (
                    <li>
                      <EmptyState
                        title="No elevated forecasts"
                        description="No component in this lot is forecast to cross the failure threshold inside the 168-hour horizon."
                        size="sm"
                      />
                    </li>
                  ) : null}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Anomalies ------------------------------------------------------ */}
        <TabsContent value="anomalies" className="mt-4">
          <LotAnomaliesTable
            rows={anomalies.data?.items ?? []}
            isLoading={anomalies.isLoading}
            error={anomalies.error}
            onOpen={(anomaly) => navigate(`/anomalies/${anomaly.anomalyId}`)}
          />
        </TabsContent>

        {/* Risk ----------------------------------------------------------- */}
        <TabsContent value="risk" className="mt-4 space-y-3">
          <RiskMatrix cells={risk.data?.matrix} isLoading={risk.isLoading} />
        </TabsContent>

        {/* Reports -------------------------------------------------------- */}
        <TabsContent value="reports" className="mt-4">
          <Card>
            <CardContent className="pt-4">
              <EmptyState
                icon={ClipboardList}
                title="No reports generated for this lot"
                description="Generate a lot health report to capture the current screening outcome, spec excursions and AI findings as a signed artefact."
                action={{ label: 'Generate report', onClick: () => navigate(`/reports?prefill=${record.id}`) }}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function ChannelChart({
  lotId,
  components,
  showAllChannels = false,
}: {
  lotId: string;
  components: EssComponent[];
  showAllChannels?: boolean;
}) {
  const [channel, setChannel] = React.useState<MeasurementType>('temperature');
  // Charting the highest-risk part in the lot is more informative than an
  // average, which smooths away exactly the excursion worth seeing.
  const focusId = components[0]?.componentId;
  const series = useMeasurementSeries(focusId, channel);
  const descriptor = MEASUREMENT_CATALOG[channel];

  const rows = (series.data?.points ?? []).map((point) => ({
    timestamp: point.timestamp,
    value: point.value,
    baseline: point.baseline,
  }));

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>{descriptor.label} response</CardTitle>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {focusId ? `Highest-risk component in this lot · ${focusId}` : 'No components loaded'}
          </p>
        </div>
        <Select value={channel} onValueChange={(value) => setChannel(value as MeasurementType)}>
          <SelectTrigger size="sm" className="w-36 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CHART_CHANNELS.map((entry) => (
              <SelectItem key={entry} value={entry}>
                {MEASUREMENT_CATALOG[entry].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent className={showAllChannels ? 'space-y-4' : undefined}>
        <LineChart
          data={rows}
          xKey="timestamp"
          height={showAllChannels ? 300 : 268}
          isLoading={series.isLoading}
          error={series.error}
          xTickFormatter={(value) => formatDate(String(value), 'd MMM HH:mm')}
          labelFormatter={(value) => formatDateTime(String(value))}
          yTickFormatter={(value) => `${value}`}
          valueFormatter={(value) => `${Number(value).toFixed(descriptor.precision)} ${descriptor.unit}`}
          referenceLines={[
            { value: descriptor.nominalMax, label: 'USL', color: CHART_COLORS.critical },
            { value: descriptor.nominalMin, label: 'LSL', color: CHART_COLORS.critical },
          ]}
          series={[
            { key: 'value', label: descriptor.label, color: CHART_COLORS.primary },
            { key: 'baseline', label: 'Baseline', color: CHART_COLORS.muted, dashed: true, strokeWidth: 1.25 },
          ]}
          description={`${descriptor.label} readings for lot ${lotId} against its specification limits.`}
        />

        {series.data ? (
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-5">
            <Stat label="Mean" value={`${series.data.stats.mean} ${descriptor.unit}`} />
            <Stat label="Std dev" value={`${series.data.stats.stdDev}`} />
            <Stat label="Min" value={`${series.data.stats.min}`} />
            <Stat label="Max" value={`${series.data.stats.max}`} />
            <Stat
              label="Cpk"
              value={String(series.data.stats.cpk)}
              intent={series.data.stats.cpk < 1.33 ? 'critical' : 'healthy'}
            />
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  intent,
}: {
  label: string;
  value: string;
  intent?: 'healthy' | 'critical';
}) {
  return (
    <div className="min-w-0">
      <dt className="label-meta">{label}</dt>
      <dd
        className={cn(
          'truncate text-sm font-semibold tabular-nums',
          intent === 'healthy' && 'text-healthy',
          intent === 'critical' && 'text-critical',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function LotComponentsTable({
  table,
  query,
  onOpen,
}: {
  lotId: string;
  table: ReturnType<typeof useTableState>;
  query: ReturnType<typeof useComponentsForLot>;
  onOpen: (component: EssComponent) => void;
}) {
  const columns: DataTableColumn<EssComponent>[] = [
    {
      id: 'componentId',
      header: 'Component ID',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-40',
      cell: (component) => <span className="ident-sm font-semibold">{component.componentId}</span>,
    },
    { id: 'type', header: 'Type', sortable: true, cell: (component) => <span className="text-xs">{component.type}</span> },
    {
      id: 'healthScore',
      header: 'Health',
      sortable: true,
      width: 'w-40',
      cell: (component) => <HealthScore value={component.healthScore} variant="bar" />,
    },
    {
      id: 'riskScore',
      header: 'Risk',
      sortable: true,
      width: 'w-32',
      cell: (component) => <RiskBadge level={component.riskLevel} score={component.riskScore} showScore />,
    },
    {
      id: 'anomalyScore',
      header: 'Anomaly',
      sortable: true,
      numeric: true,
      width: 'w-24',
      cell: (component) => component.anomalyScore.toFixed(2),
    },
    {
      id: 'failureWindow',
      header: 'Failure Window',
      width: 'w-32',
      cell: (component) => (
        <span className={cn('text-xs', component.failureWindow ? 'text-critical' : 'text-muted-foreground')}>
          {component.failureWindow ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-32',
      cell: (component) => <StatusBadge kind="health" value={component.status} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={query.data?.items}
      rowKey={(component) => component.id}
      isLoading={query.isLoading}
      isFetching={query.isFetching}
      error={query.error}
      onRowClick={onOpen}
      pagination={query.data?.pagination}
      onPageChange={table.setPage}
      onPageSizeChange={table.setPageSize}
      sort={table.sort}
      onSortChange={table.toggleSort}
      caption="Components belonging to this lot, with health, risk and predicted failure window."
      emptyTitle="No components recorded"
      emptyDescription="Components appear once measurement data for this lot has been ingested."
    />
  );
}

function LotAnomaliesTable({
  rows,
  isLoading,
  error,
  onOpen,
}: {
  rows: Anomaly[];
  isLoading: boolean;
  error: unknown;
  onOpen: (anomaly: Anomaly) => void;
}) {
  const columns: DataTableColumn<Anomaly>[] = [
    {
      id: 'anomalyId',
      header: 'Anomaly ID',
      locked: true,
      primary: true,
      width: 'w-36',
      cell: (anomaly) => <span className="ident-sm font-semibold">{anomaly.anomalyId}</span>,
    },
    {
      id: 'componentId',
      header: 'Component',
      width: 'w-40',
      cell: (anomaly) => <span className="ident-sm">{anomaly.componentId}</span>,
    },
    { id: 'model', header: 'Model', width: 'w-44', cell: (anomaly) => <span className="text-xs">{anomaly.model}</span> },
    {
      id: 'score',
      header: 'Score',
      numeric: true,
      width: 'w-20',
      cell: (anomaly) => <span className="font-semibold">{anomaly.score.toFixed(2)}</span>,
    },
    {
      id: 'detectedAt',
      header: 'Detected',
      width: 'w-28',
      cell: (anomaly) => <span className="text-xs">{formatRelative(anomaly.detectedAt)}</span>,
    },
    {
      id: 'severity',
      header: 'Severity',
      width: 'w-28',
      cell: (anomaly) => <StatusBadge kind="severity" value={anomaly.severity} />,
    },
    {
      id: 'status',
      header: 'Status',
      width: 'w-32',
      cell: (anomaly) => <StatusBadge kind="anomaly" value={anomaly.status} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(anomaly) => anomaly.id}
      isLoading={isLoading}
      error={error}
      onRowClick={onOpen}
      columnControl={false}
      caption="Anomalies detected on components in this lot."
      emptyTitle="No anomalies detected"
      emptyDescription="No reading in this lot has exceeded the detection threshold on any of the three models."
    />
  );
}
