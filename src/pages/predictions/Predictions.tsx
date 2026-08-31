import * as React from 'react';
import { LayoutGrid, List, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MetricCard } from '@/components/common/MetricCard';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { RiskBadge } from '@/components/common/RiskBadge';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfidenceBandChart } from '@/components/charts/ConfidenceBandChart';
import { ChartLegend } from '@/components/charts/ChartContainer';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { PredictionCard } from '@/components/ai/PredictionCard';
import { PredictionTimeline } from '@/components/ai/PredictionTimeline';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import { ModelBadge } from '@/components/ai/ModelBadge';
import { FeatureImportance } from '@/components/ai/FeatureImportance';
import { usePredictions } from '@/hooks/usePredictions';
import { useTableState } from '@/hooks/useTableState';
import type { Prediction } from '@/types/prediction';
import { RISK_LEVELS } from '@/types/common';
import { COMPONENT_TYPES } from '@/types/component';
import { RISK_LEVEL_LABELS } from '@/utils/riskUtils';
import { formatDateTime, formatRelative } from '@/utils/dateUtils';
import { formatPercent } from '@/utils/formatting';
import { average } from '@/utils/collections';
import { mockLots } from '@/data/mockLots';

/**
 * AI Predictions.
 *
 * This screen has to make the model's output legible, not merely display it,
 * so it leads with a full-width forecast for one component — observed history,
 * dashed prediction, shaded uncertainty — and only then drops into the list.
 * The visual grammar (solid = measured, dashed = modelled, band = uncertainty)
 * is identical everywhere predictions appear.
 */
export default function Predictions() {
  const navigate = useNavigate();
  const [view, setView] = React.useState<'grid' | 'table'>('grid');
  const [focusId, setFocusId] = React.useState<string | null>(null);

  const table = useTableState({
    defaultSort: { field: 'currentHealth', direction: 'asc' },
    filterKeys: ['riskLevel', 'componentType', 'lotNumber'],
    defaultPageSize: 12,
  });

  const { data, isLoading, isFetching, error, refetch } = usePredictions(table.queryParams);

  const rows = data?.items ?? [];
  const focus = rows.find((row) => row.componentId === focusId) ?? rows[0];

  const averageConfidence = rows.length ? average(rows.map((row) => row.overallConfidence)) : 0;
  const criticalCount = rows.filter((row) => row.riskLevel === 'critical').length;
  const withinHorizon = rows.filter((row) => {
    const last = row.horizons[row.horizons.length - 1];
    return last ? last.healthScore < 40 : false;
  }).length;

  const filters: FilterDefinition[] = [
    {
      key: 'riskLevel',
      label: 'Risk',
      options: RISK_LEVELS.map((level) => ({ label: RISK_LEVEL_LABELS[level], value: level })),
    },
    {
      key: 'componentType',
      label: 'Component type',
      options: COMPONENT_TYPES.map((type) => ({ label: type, value: type })),
    },
    {
      key: 'lotNumber',
      label: 'Lot',
      options: mockLots.map((lot) => ({ label: lot.lotNumber, value: lot.lotNumber })),
    },
  ];

  const columns: DataTableColumn<Prediction>[] = [
    {
      id: 'componentId',
      header: 'Component',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-40',
      cell: (row) => <span className="ident-sm font-semibold">{row.componentId}</span>,
    },
    { id: 'componentType', header: 'Type', sortable: true, cell: (row) => <span className="text-xs">{row.componentType}</span> },
    {
      id: 'lotNumber',
      header: 'Lot',
      sortable: true,
      width: 'w-32',
      cell: (row) => <span className="ident-sm">{row.lotNumber}</span>,
    },
    {
      id: 'currentHealth',
      header: 'Health trajectory',
      sortable: true,
      width: 'w-64',
      cell: (row) => (
        <PredictionTimeline currentHealth={row.currentHealth} horizons={row.horizons} size="sm" />
      ),
    },
    {
      id: 'overallConfidence',
      header: 'Confidence',
      sortable: true,
      width: 'w-32',
      cell: (row) => <ConfidenceIndicator value={row.overallConfidence} variant="segments" />,
    },
    {
      id: 'potentialFailureMode',
      header: 'Failure mode',
      hiddenByDefault: true,
      cell: (row) => <span className="text-xs">{row.potentialFailureMode ?? '—'}</span>,
    },
    {
      id: 'generatedAt',
      header: 'Updated',
      sortable: true,
      width: 'w-28',
      cell: (row) => <span className="text-xs">{formatRelative(row.generatedAt)}</span>,
    },
    {
      id: 'riskLevel',
      header: 'Risk',
      sortable: true,
      width: 'w-28',
      cell: (row) => <RiskBadge level={row.riskLevel} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Predictions"
        subtitle="Degradation forecasts across 24, 48, 96 and 168-hour horizons, with calibrated confidence intervals from the deployed model."
        meta={focus ? <ModelBadge model={focus.model} /> : null}
        actions={
          <Tabs value={view} onValueChange={(value) => setView(value as 'grid' | 'table')}>
            <TabsList variant="pill">
              <TabsTrigger value="grid">
                <LayoutGrid aria-hidden="true" />
                Cards
              </TabsTrigger>
              <TabsTrigger value="table">
                <List aria-hidden="true" />
                Table
              </TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Components forecast"
          value={data?.pagination.total ?? 0}
          icon={Sparkles}
          intent="ai"
          context="Refreshed hourly from the production model"
        />
        <MetricCard
          label="Critical trajectory"
          value={criticalCount}
          intent="critical"
          context="Forecast risk in the critical band"
        />
        <MetricCard
          label="Crossing threshold"
          value={withinHorizon}
          intent="warning"
          context="Below 40% health inside 168 hours"
          help="Components whose 168-hour forecast falls below the failure threshold."
        />
        <Card className="p-3.5">
          <ConfidenceIndicator value={averageConfidence} />
          <p className="mt-2 text-xs text-muted-foreground">Mean confidence across this page</p>
        </Card>
      </div>

      {/* Focus forecast */}
      {isLoading ? (
        <CardSkeleton lines={8} />
      ) : focus ? (
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="min-w-0">
              <CardTitle as="h2">Forecast detail</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Observed measurements to the left of the marker; model output and uncertainty to the right.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={focus.componentId} onValueChange={setFocusId}>
                <SelectTrigger size="sm" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rows.slice(0, 24).map((row) => (
                    <SelectItem key={row.componentId} value={row.componentId}>
                      {row.componentId}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ModelBadge model={focus.model} />
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
              <div className="space-y-3">
                <ChartLegend
                  items={[
                    { label: 'Observed', color: CHART_COLORS.primary },
                    { label: 'Predicted', color: CHART_COLORS.ai, dashed: true },
                    { label: '95% confidence interval', color: CHART_COLORS.ai, area: true },
                  ]}
                />
                <ConfidenceBandChart
                  data={focus.series}
                  xKey="offsetHours"
                  height={320}
                  failureThreshold={40}
                  forecastStart={0}
                  xTickFormatter={(value) => {
                    const hours = Number(value);
                    return hours === 0 ? 'Now' : hours > 0 ? `+${hours}h` : `${hours}h`;
                  }}
                  labelFormatter={(value) => {
                    const hours = Number(value);
                    return hours === 0
                      ? 'Now'
                      : hours > 0
                        ? `${hours} hours ahead`
                        : `${Math.abs(hours)} hours ago`;
                  }}
                  description={`Health forecast for ${focus.componentId} with a 95 percent confidence band and the failure threshold marked at 40 percent.`}
                />
              </div>

              <div className="space-y-4">
                <div>
                  <p className="label-meta mb-1.5">Health trajectory</p>
                  <PredictionTimeline currentHealth={focus.currentHealth} horizons={focus.horizons} />
                </div>

                <div>
                  <p className="label-meta mb-2">Prediction drivers</p>
                  <FeatureImportance factors={focus.drivers} limit={5} />
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3">
                  <Meta label="Model" value={focus.model.name} />
                  <Meta label="Version" value={focus.model.version} />
                  <Meta
                    label="Confidence"
                    value={formatPercent(focus.overallConfidence, { fraction: true })}
                  />
                  <Meta label="Horizon" value="168 hours" />
                  <Meta label="Last updated" value={formatRelative(focus.generatedAt)} />
                  <Meta label="Failure mode" value={focus.potentialFailureMode ?? 'None identified'} />
                </dl>

                <p className="text-2xs leading-relaxed text-muted-foreground">
                  Generated {formatDateTime(focus.generatedAt)} by {focus.model.name} {focus.model.version} (
                  {focus.model.algorithm}). Forecasts are decision support and require engineering review
                  before any disposition.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <FilterBar
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search component, type or lot…"
        filters={filters}
        values={table.filters}
        onFilterChange={table.setFilter}
        onClear={table.clearFilters}
      />

      {view === 'grid' ? (
        isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <CardSkeleton key={index} lines={4} />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="pt-4">
              <EmptyState
                icon={Sparkles}
                title="No forecasts match these filters"
                description="Predictions are generated for every monitored component. Clear a filter to see them."
                action={{ label: 'Clear filters', onClick: table.clearFilters }}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {rows.map((row) => (
              <PredictionCard key={row.id} prediction={row} />
            ))}
          </div>
        )
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          onRetry={() => void refetch()}
          onRowClick={(row) => navigate(`/components/${row.componentId}`)}
          pagination={data?.pagination}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
          sort={table.sort}
          onSortChange={table.toggleSort}
          caption="Degradation forecasts by component, with health trajectory and model confidence."
          emptyTitle="No forecasts match these filters"
          emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
        />
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="label-meta">{label}</dt>
      <dd className="truncate text-xs font-medium">{value}</dd>
    </div>
  );
}
