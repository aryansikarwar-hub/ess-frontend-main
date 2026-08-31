import * as React from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, TriangleAlert } from 'lucide-react';
import { PageHeader, MetaItem, MetaStrip } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { HealthScore } from '@/components/common/HealthScore';
import { MetricCard } from '@/components/common/MetricCard';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { PageSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { LineChart } from '@/components/charts/LineChart';
import { ConfidenceBandChart } from '@/components/charts/ConfidenceBandChart';
import { ChartLegend } from '@/components/charts/ChartContainer';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { ExplainabilityPanel } from '@/components/ai/ExplainabilityPanel';
import { RootCausePanel } from '@/components/ai/RootCausePanel';
import { FeatureImportance } from '@/components/ai/FeatureImportance';
import { PredictionTimeline } from '@/components/ai/PredictionTimeline';
import { AIRecommendation } from '@/components/ai/AIRecommendation';
import { ModelBadge } from '@/components/ai/ModelBadge';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import {
  useComponent,
  useExplainability,
  useMeasurementSeries,
  useMeasurements,
  useRootCause,
} from '@/hooks/useComponents';
import { usePrediction, useAcknowledgeRecommendation } from '@/hooks/usePredictions';
import { useTableState } from '@/hooks/useTableState';
import type { ComponentDetail } from '@/types/component';
import type { Measurement, MeasurementType } from '@/types/measurement';
import { MEASUREMENT_CATALOG, MEASUREMENT_TYPE_LIST } from '@/types/measurement';
import { formatDate, formatDateTime, formatRelative } from '@/utils/dateUtils';
import { formatInteger, formatPercent } from '@/utils/formatting';
import { cn } from '@/lib/utils';

export default function ComponentDetails() {
  const { componentId = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') ?? 'overview';
  const setTab = (tab: string) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('tab', tab);
      return next;
    });

  const component = useComponent(componentId);
  const prediction = usePrediction(componentId);
  const explainability = useExplainability(componentId);
  const rootCause = useRootCause(componentId);
  const acknowledge = useAcknowledgeRecommendation();

  if (component.isLoading) return <PageSkeleton />;
  if (component.isError || !component.data) {
    return <ErrorState error={component.error} onRetry={() => void component.refetch()} />;
  }

  const record = component.data;
  const atRisk = record.riskLevel === 'high' || record.riskLevel === 'critical';

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/components')} className="-ml-2">
        <ArrowLeft aria-hidden="true" />
        All components
      </Button>

      <PageHeader
        title={record.componentId}
        subtitle={`${record.type} · ${record.manufacturer} · Part ${record.partNumber}`}
        meta={
          <>
            <StatusBadge kind="health" value={record.status} />
            <RiskBadge level={record.riskLevel} score={record.riskScore} showScore />
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/anomalies?component=${record.componentId}`}>View anomalies</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to={`/investigations?component=${record.componentId}`}>
                <ClipboardList aria-hidden="true" />
                Open investigation
              </Link>
            </Button>
          </>
        }
      >
        <MetaStrip>
          <MetaItem label="Serial" value={<span className="font-mono">{record.serialNumber}</span>} />
          <MetaItem
            label="Lot"
            value={
              <Link to={`/lots/${record.lotId}`} className="text-primary hover:underline">
                {record.lotNumber}
              </Link>
            }
          />
          <MetaItem label="Installed" value={formatDate(record.installationDate)} />
          <MetaItem label="Operating hours" value={formatInteger(record.operatingHours)} />
          <MetaItem label="Last reading" value={formatRelative(record.lastMeasurementAt)} />
        </MetaStrip>
      </PageHeader>

      {/* Failure banner — the single most consequential fact on this page. */}
      {atRisk && record.failureWindow ? (
        <div className="flex flex-col gap-2 rounded-md border border-critical/30 bg-critical-soft p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-critical">
                Failure predicted within {record.failureWindow}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                {formatPercent(record.failureProbability, { fraction: true })} probability
                {record.potentialFailureMode ? ` · ${record.potentialFailureMode}` : ''}
                {record.predictedFailureAt ? ` · estimated ${formatDateTime(record.predictedFailureAt)}` : ''}
              </p>
            </div>
          </div>
          {prediction.data ? <ModelBadge model={prediction.data.model} /> : null}
        </div>
      ) : null}

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-4 p-3.5">
          <HealthScore value={record.healthScore} />
          <div className="min-w-0">
            <p className="label-meta">Health Score</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {record.degradedChannels.length === 0
                ? 'All channels in specification'
                : `${record.degradedChannels.length} channel${record.degradedChannels.length === 1 ? '' : 's'} degraded`}
            </p>
          </div>
        </Card>

        <MetricCard
          label="Risk Score"
          value={record.riskScore}
          intent={atRisk ? 'critical' : 'warning'}
          context={record.potentialFailureMode ?? 'No dominant failure mode'}
        />

        <MetricCard
          label="Anomaly Score"
          value={record.anomalyScore.toFixed(2)}
          intent={record.anomalyScore >= 0.62 ? 'critical' : 'neutral'}
          context="Detection threshold 0.62"
          help="Highest detector score across the isolation forest, LOF and autoencoder."
        />

        <Card className="p-3.5">
          <ConfidenceIndicator value={record.confidence} />
          <p className="mt-2 text-xs text-muted-foreground">
            Failure probability {formatPercent(record.failureProbability, { fraction: true })}
          </p>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="measurements">Measurements</TabsTrigger>
          <TabsTrigger value="degradation">Degradation</TabsTrigger>
          <TabsTrigger value="explainability">Explainability</TabsTrigger>
          <TabsTrigger value="anomaly">Anomaly Score</TabsTrigger>
        </TabsList>

        {/* Overview ------------------------------------------------------- */}
        <TabsContent value="overview" className="mt-4 space-y-3">
          {prediction.data?.recommendation ? (
            <AIRecommendation
              recommendation={prediction.data.recommendation}
              defaultExpanded
              onAcknowledge={(id) => acknowledge.mutate(id)}
              isAcknowledging={acknowledge.isPending}
            />
          ) : null}

          <div className="grid gap-3 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <DegradationChart component={record} />

            <Card>
              <CardHeader>
                <CardTitle>Forecast horizons</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Health at each prediction horizon with the model's confidence.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {prediction.data ? (
                  <>
                    <PredictionTimeline
                      currentHealth={prediction.data.currentHealth}
                      horizons={prediction.data.horizons}
                    />

                    <dl className="space-y-2">
                      {prediction.data.horizons.map((horizon) => (
                        <div key={horizon.horizonHours} className="flex items-center justify-between gap-3">
                          <dt className="text-xs text-muted-foreground">{horizon.horizonHours} hours</dt>
                          <dd className="flex items-center gap-2.5">
                            <span className="text-xs tabular-nums">
                              {formatPercent(horizon.failureProbability, { fraction: true })} failure
                            </span>
                            <ConfidenceIndicator value={horizon.confidence} variant="segments" size="sm" />
                            <RiskBadge level={horizon.riskLevel} size="sm" />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            <ExplainabilityPanel
              data={explainability.data}
              isLoading={explainability.isLoading}
              error={explainability.error}
              onRetry={() => void explainability.refetch()}
            />
            <RootCausePanel
              data={rootCause.data}
              isLoading={rootCause.isLoading}
              error={rootCause.error}
              onRetry={() => void rootCause.refetch()}
            />
          </div>
        </TabsContent>

        {/* Measurements --------------------------------------------------- */}
        <TabsContent value="measurements" className="mt-4 space-y-3">
          <MeasurementSection componentId={componentId} />
        </TabsContent>

        {/* Degradation ---------------------------------------------------- */}
        <TabsContent value="degradation" className="mt-4 space-y-3">
          <DegradationChart component={record} height={340} />
        </TabsContent>

        {/* Explainability ------------------------------------------------- */}
        <TabsContent value="explainability" className="mt-4 space-y-3">
          <div className="grid gap-3 xl:grid-cols-2">
            <ExplainabilityPanel
              data={explainability.data}
              isLoading={explainability.isLoading}
              error={explainability.error}
            />
            <Card>
              <CardHeader>
                <CardTitle>Feature importance</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Ranked contributions with the current reading for each feature.
                </p>
              </CardHeader>
              <CardContent>
                <FeatureImportance factors={record.featureImportance} />
              </CardContent>
            </Card>
          </div>
          <RootCausePanel data={rootCause.data} isLoading={rootCause.isLoading} />
        </TabsContent>

        {/* Anomaly score -------------------------------------------------- */}
        <TabsContent value="anomaly" className="mt-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Anomaly score over time</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Detector output against the 0.62 alerting threshold.
                </p>
              </div>
              <ChartLegend
                items={[
                  { label: 'Anomaly score', color: CHART_COLORS.violet },
                  { label: 'Threshold', color: CHART_COLORS.critical, dashed: true },
                ]}
              />
            </CardHeader>
            <CardContent>
              <LineChart
                data={record.anomalyScoreSeries}
                xKey="timestamp"
                height={300}
                xTickFormatter={(value) => formatDate(String(value), 'd MMM HH:mm')}
                labelFormatter={(value) => formatDateTime(String(value))}
                valueFormatter={(value) => Number(value).toFixed(3)}
                yDomain={[0, 1]}
                referenceLines={[
                  { value: 0.62, label: 'Detection threshold', color: CHART_COLORS.critical },
                ]}
                series={[{ key: 'score', label: 'Anomaly score', color: CHART_COLORS.violet }]}
                description={`Anomaly detector score for ${record.componentId} over the last seven days.`}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function DegradationChart({
  component,
  height = 300,
}: {
  component: ComponentDetail;
  height?: number;
}) {
  const prediction = usePrediction(component.componentId);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>Predicted degradation</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Observed health with the model's forecast and 95% confidence interval.
          </p>
        </div>
        {prediction.data ? <ModelBadge model={prediction.data.model} /> : null}
      </CardHeader>

      <CardContent className="space-y-3">
        <ChartLegend
          items={[
            { label: 'Observed', color: CHART_COLORS.primary },
            { label: 'Predicted', color: CHART_COLORS.ai, dashed: true },
            { label: '95% confidence interval', color: CHART_COLORS.ai, area: true },
          ]}
        />
        <ConfidenceBandChart
          data={prediction.data?.series ?? []}
          xKey="offsetHours"
          height={height}
          isLoading={prediction.isLoading}
          error={prediction.error}
          failureThreshold={40}
          forecastStart={0}
          xTickFormatter={(value) => {
            const hours = Number(value);
            return hours === 0 ? 'Now' : hours > 0 ? `+${hours}h` : `${hours}h`;
          }}
          labelFormatter={(value) => {
            const hours = Number(value);
            return hours === 0 ? 'Now' : hours > 0 ? `${hours} hours ahead` : `${Math.abs(hours)} hours ago`;
          }}
          description={`Health history and forecast for ${component.componentId}, with the failure threshold marked at 40 percent.`}
        />
      </CardContent>
    </Card>
  );
}

function MeasurementSection({ componentId }: { componentId: string }) {
  const [channel, setChannel] = React.useState<MeasurementType>('temperature');
  const series = useMeasurementSeries(componentId, channel);
  const table = useTableState({ defaultSort: { field: 'recordedAt', direction: 'desc' }, syncToUrl: false });
  const measurements = useMeasurements(componentId, table.queryParams);
  const descriptor = MEASUREMENT_CATALOG[channel];

  const rows = (series.data?.points ?? []).map((point) => ({
    timestamp: point.timestamp,
    value: point.value,
    baseline: point.baseline,
  }));

  const columns: DataTableColumn<Measurement>[] = [
    {
      id: 'recordedAt',
      header: 'Recorded',
      sortable: true,
      primary: true,
      width: 'w-40',
      cell: (row) => <span className="text-xs">{formatDateTime(row.recordedAt)}</span>,
    },
    {
      id: 'type',
      header: 'Channel',
      sortable: true,
      width: 'w-36',
      cell: (row) => <span className="text-xs">{MEASUREMENT_CATALOG[row.type].label}</span>,
    },
    {
      id: 'value',
      header: 'Value',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (row) => (
        <span className={cn('font-semibold tabular-nums', !row.inSpec && 'text-critical')}>
          {row.value.toFixed(MEASUREMENT_CATALOG[row.type].precision)} {row.unit}
        </span>
      ),
    },
    {
      id: 'deviationSigma',
      header: 'Deviation',
      sortable: true,
      numeric: true,
      width: 'w-24',
      cell: (row) => (
        <span className={cn('tabular-nums', Math.abs(row.deviationSigma) > 3 && 'text-critical')}>
          {row.deviationSigma > 0 ? '+' : ''}
          {row.deviationSigma.toFixed(2)}σ
        </span>
      ),
    },
    { id: 'cycle', header: 'Cycle', sortable: true, numeric: true, width: 'w-20', cell: (row) => row.cycle },
    { id: 'chamberId', header: 'Chamber', width: 'w-24', cell: (row) => <span className="ident-sm">{row.chamberId}</span> },
    {
      id: 'inSpec',
      header: 'In Spec',
      width: 'w-24',
      cell: (row) => (
        <StatusBadge kind="severity" value={row.inSpec ? 'info' : 'critical'} size="sm" />
      ),
    },
  ];

  return (
    <>
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div className="min-w-0">
            <CardTitle>{descriptor.label} history</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Readings against the {descriptor.nominalMin}–{descriptor.nominalMax} {descriptor.unit}{' '}
              specification window.
            </p>
          </div>
          <Select value={channel} onValueChange={(value) => setChannel(value as MeasurementType)}>
            <SelectTrigger size="sm" className="w-40 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEASUREMENT_TYPE_LIST.filter((entry) => entry.key !== 'cycleCount').map((entry) => (
                <SelectItem key={entry.key} value={entry.key}>
                  {entry.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent className="space-y-3">
          <LineChart
            data={rows}
            xKey="timestamp"
            height={280}
            isLoading={series.isLoading}
            error={series.error}
            xTickFormatter={(value) => formatDate(String(value), 'd MMM HH:mm')}
            labelFormatter={(value) => formatDateTime(String(value))}
            valueFormatter={(value) => `${Number(value).toFixed(descriptor.precision)} ${descriptor.unit}`}
            referenceLines={[
              { value: descriptor.nominalMax, label: 'USL', color: CHART_COLORS.critical },
              { value: descriptor.nominalMin, label: 'LSL', color: CHART_COLORS.critical },
            ]}
            series={[
              { key: 'value', label: descriptor.label, color: CHART_COLORS.primary },
              { key: 'baseline', label: 'Baseline', color: CHART_COLORS.muted, dashed: true, strokeWidth: 1.25 },
            ]}
            description={`${descriptor.label} readings for ${componentId} against its specification limits.`}
          />

          {series.data ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-6">
              <MiniStat label="Mean" value={`${series.data.stats.mean}`} />
              <MiniStat label="Std dev" value={`${series.data.stats.stdDev}`} />
              <MiniStat label="Min" value={`${series.data.stats.min}`} />
              <MiniStat label="Max" value={`${series.data.stats.max}`} />
              <MiniStat
                label="Cpk"
                value={String(series.data.stats.cpk)}
                intent={series.data.stats.cpk < 1.33 ? 'critical' : 'healthy'}
              />
              <MiniStat
                label="Out of spec"
                value={String(series.data.stats.outOfSpecCount)}
                intent={series.data.stats.outOfSpecCount > 0 ? 'critical' : 'healthy'}
              />
            </dl>
          ) : null}
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        rows={measurements.data?.items}
        rowKey={(row) => row.id}
        isLoading={measurements.isLoading}
        isFetching={measurements.isFetching}
        error={measurements.error}
        pagination={measurements.data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="Individual measurement records for this component."
        emptyTitle="No measurements recorded"
        emptyDescription="Readings appear here once ESS data for this component has been ingested and parsed."
      />
    </>
  );
}

function MiniStat({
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
