import * as React from 'react';
import { GitCompareArrows } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import { ExportMenu } from '@/components/common/ExportMenu';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { HealthScore } from '@/components/common/HealthScore';
import { RiskBadge } from '@/components/common/RiskBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { LineChart } from '@/components/charts/LineChart';
import { BarChart } from '@/components/charts/BarChart';
import { ScatterChart } from '@/components/charts/ScatterChart';
import { Histogram } from '@/components/charts/Histogram';
import { BoxPlot } from '@/components/charts/BoxPlot';
import { Heatmap } from '@/components/charts/Heatmap';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { useAnalytics } from '@/hooks/useAnalytics';
import type {
  AnalyticsFilters,
  ComponentPerformanceRow,
  FailurePattern,
  LotComparisonRow,
  ParametricPoint,
} from '@/types/analytics';
import type { MeasurementType } from '@/types/measurement';
import { MEASUREMENT_CATALOG, MEASUREMENT_TYPE_LIST } from '@/types/measurement';
import { RISK_TOKENS } from '@/utils/riskUtils';
import { formatDate, presetToRange } from '@/utils/dateUtils';
import { formatInteger, formatPercent } from '@/utils/formatting';
import { mockLots } from '@/data/mockLots';

export default function Analytics() {
  const [filters, setFilters] = React.useState<Partial<AnalyticsFilters>>(() => ({
    ...presetToRange('30d'),
    measurement: 'temperature',
    compareMeasurement: 'vibration',
    lotIds: [],
  }));

  const { data, isLoading, error, refetch } = useAnalytics(filters);
  const channel = filters.measurement ?? 'temperature';
  const compareChannel = filters.compareMeasurement ?? 'vibration';
  const descriptor = MEASUREMENT_CATALOG[channel];

  const update = (patch: Partial<AnalyticsFilters>) =>
    setFilters((current) => ({ ...current, ...patch }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Analytics"
        subtitle="Trend, parametric, correlation and failure-pattern analysis across the whole screening programme."
        actions={
          <>
            <DateRangePicker
              value={{
                from: filters.from ?? presetToRange('30d').from,
                to: filters.to ?? presetToRange('30d').to,
              }}
              onChange={(range) => update(range)}
            />
            <ExportMenu
              rows={(data?.lotComparison ?? []) as unknown as Record<string, unknown>[]}
              fileName="ess-lot-comparison"
              columns={[
                { key: 'lotNumber', header: 'Lot' },
                { key: 'product', header: 'Product' },
                { key: 'healthScore', header: 'Health Score' },
                { key: 'riskScore', header: 'Risk Score' },
                { key: 'yieldPercent', header: 'Yield %' },
                { key: 'anomalyCount', header: 'Anomalies' },
                { key: 'componentCount', header: 'Components' },
                { key: 'predictionConfidence', header: 'Prediction Confidence' },
              ]}
            />
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <ChannelSelect
            label="Primary measurement"
            value={channel}
            onChange={(value) => update({ measurement: value })}
          />
          <ChannelSelect
            label="Compare against"
            value={compareChannel}
            onChange={(value) => update({ compareMeasurement: value })}
          />
          <Select
            value={filters.lotIds?.[0] ?? 'all'}
            onValueChange={(value) => update({ lotIds: value === 'all' ? [] : [value] })}
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue placeholder="All lots" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All lots</SelectItem>
              {mockLots.map((lot) => (
                <SelectItem key={lot.id} value={lot.id}>
                  {lot.lotNumber}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </PageHeader>

      <Tabs defaultValue="trend">
        <TabsList>
          <TabsTrigger value="trend">Trend Analysis</TabsTrigger>
          <TabsTrigger value="performance">Component Performance</TabsTrigger>
          <TabsTrigger value="lots">Lot Comparison</TabsTrigger>
          <TabsTrigger value="failures">Failure Patterns</TabsTrigger>
          <TabsTrigger value="parametric">Parametric</TabsTrigger>
          <TabsTrigger value="correlation">Correlation</TabsTrigger>
        </TabsList>

        {/* Trend ---------------------------------------------------------- */}
        <TabsContent value="trend" className="mt-4 space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Health, risk and detection trend</CardTitle>
              <p className="text-xs text-muted-foreground">
                Population averages across the selected period, with anomaly counts on the same timeline.
              </p>
            </CardHeader>
            <CardContent>
              <LineChart
                data={data?.trend ?? []}
                xKey="date"
                height={320}
                isLoading={isLoading}
                error={error}
                xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
                labelFormatter={(value) => formatDate(String(value), 'EEEE d MMM yyyy')}
                valueFormatter={(value, key) =>
                  key === 'anomalies' ? `${value}` : `${Number(value).toFixed(1)}`
                }
                series={[
                  { key: 'averageHealth', label: 'Mean health', color: CHART_COLORS.healthy },
                  { key: 'averageRisk', label: 'Mean risk', color: CHART_COLORS.critical },
                  { key: 'anomalies', label: 'Anomalies', color: CHART_COLORS.amber, dashed: true },
                ]}
                description="Average component health, average risk score and daily anomaly counts across the selected period."
              />
            </CardContent>
          </Card>

          <div className="grid gap-3 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{descriptor.label} distribution</CardTitle>
                <p className="text-xs text-muted-foreground">
                  All readings in the period against the {descriptor.nominalMin}–{descriptor.nominalMax}{' '}
                  {descriptor.unit} specification window.
                </p>
              </CardHeader>
              <CardContent>
                <Histogram
                  bins={data?.histogram ?? []}
                  isLoading={isLoading}
                  unit={descriptor.unit}
                  specLimits={{ lower: descriptor.nominalMin, upper: descriptor.nominalMax }}
                  description={`Distribution of ${descriptor.label.toLowerCase()} readings with specification limits marked.`}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{descriptor.label} spread by lot</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Median, interquartile range and outliers. A widening box means the population is diverging.
                </p>
              </CardHeader>
              <CardContent>
                <BoxPlot
                  series={data?.boxPlots ?? []}
                  isLoading={isLoading}
                  unit={descriptor.unit}
                  description={`Box plot of ${descriptor.label.toLowerCase()} readings by lot.`}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Component performance ------------------------------------------ */}
        <TabsContent value="performance" className="mt-4 space-y-3">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Card>
              <CardHeader>
                <CardTitle>Mean risk by component type</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Which part families are carrying the programme's risk.
                </p>
              </CardHeader>
              <CardContent>
                <BarChart
                  data={data?.componentPerformance ?? []}
                  xKey="componentType"
                  layout="horizontal"
                  height={300}
                  categoryWidth={130}
                  isLoading={isLoading}
                  valueFormatter={(value) => Number(value).toFixed(1)}
                  series={[
                    {
                      key: 'averageRisk',
                      label: 'Mean risk',
                      color: CHART_COLORS.critical,
                      colorFor: (row) => {
                        const score = Number((row as ComponentPerformanceRow).averageRisk);
                        return score >= 65 ? CHART_COLORS.critical : score >= 40 ? CHART_COLORS.amber : CHART_COLORS.healthy;
                      },
                    },
                  ]}
                  description="Average risk score by component type."
                />
              </CardContent>
            </Card>

            <PerformanceTable rows={data?.componentPerformance ?? []} isLoading={isLoading} />
          </div>
        </TabsContent>

        {/* Lot comparison -------------------------------------------------- */}
        <TabsContent value="lots" className="mt-4 space-y-3">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Lot comparison</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Health against yield, sized by component count, coloured by risk.
                </p>
              </div>
              <Badge variant="muted" size="sm">
                <GitCompareArrows aria-hidden="true" />
                {data?.lotComparison.length ?? 0} lots
              </Badge>
            </CardHeader>
            <CardContent>
              <BarChart
                data={data?.lotComparison ?? []}
                xKey="lotNumber"
                height={280}
                isLoading={isLoading}
                valueFormatter={(value) => Number(value).toFixed(1)}
                series={[
                  { key: 'healthScore', label: 'Health', color: CHART_COLORS.healthy },
                  { key: 'riskScore', label: 'Risk', color: CHART_COLORS.critical },
                  { key: 'yieldPercent', label: 'Yield', color: CHART_COLORS.primary },
                ]}
                description="Health, risk and yield compared across lots."
              />
            </CardContent>
          </Card>

          <LotComparisonTable rows={data?.lotComparison ?? []} isLoading={isLoading} />
        </TabsContent>

        {/* Failure patterns ------------------------------------------------ */}
        <TabsContent value="failures" className="mt-4 space-y-3">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader>
                <CardTitle>Failure mode frequency</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Predicted failure mechanisms across every at-risk component.
                </p>
              </CardHeader>
              <CardContent>
                <BarChart
                  data={data?.failurePatterns ?? []}
                  xKey="mode"
                  layout="horizontal"
                  height={300}
                  categoryWidth={170}
                  isLoading={isLoading}
                  valueFormatter={(value) => `${value} components`}
                  series={[{ key: 'occurrences', label: 'Occurrences', color: CHART_COLORS.violet }]}
                  description="Frequency of each predicted failure mode."
                />
              </CardContent>
            </Card>

            <FailurePatternList patterns={data?.failurePatterns ?? []} isLoading={isLoading} />
          </div>
        </TabsContent>

        {/* Parametric ------------------------------------------------------ */}
        <TabsContent value="parametric" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>
                {MEASUREMENT_CATALOG[channel].label} against {MEASUREMENT_CATALOG[compareChannel].label}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                One point per component, coloured by risk band. Clusters indicate a batch-level effect rather
                than isolated part variation.
              </p>
            </CardHeader>
            <CardContent>
              {/* The generic is supplied explicitly so the tooltip and colour
                  callbacks stay typed as ParametricPoint even when the query
                  data is still undefined. */}
              <ScatterChart<ParametricPoint>
                data={data?.parametric ?? []}
                xLabel={`${MEASUREMENT_CATALOG[channel].label} (${MEASUREMENT_CATALOG[channel].unit})`}
                yLabel={`${MEASUREMENT_CATALOG[compareChannel].label} (${MEASUREMENT_CATALOG[compareChannel].unit})`}
                height={400}
                isLoading={isLoading}
                colorFor={(point) =>
                  RISK_TOKENS[(point.riskLevel as keyof typeof RISK_TOKENS) ?? 'low'].chart
                }
                tooltipRenderer={(point) => (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-mono font-semibold">{String(point.componentId)}</p>
                    <p className="text-muted-foreground">{String(point.lotNumber)}</p>
                    <p className="tabular-nums">
                      {MEASUREMENT_CATALOG[channel].label}: {point.x} {MEASUREMENT_CATALOG[channel].unit}
                    </p>
                    <p className="tabular-nums">
                      {MEASUREMENT_CATALOG[compareChannel].label}: {point.y}{' '}
                      {MEASUREMENT_CATALOG[compareChannel].unit}
                    </p>
                    <p className="tabular-nums">Health: {Number(point.healthScore).toFixed(0)}%</p>
                  </div>
                )}
                description="Parametric scatter of two measurement channels across the component population, coloured by risk level."
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Correlation ----------------------------------------------------- */}
        <TabsContent value="correlation" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Channel correlation matrix</CardTitle>
              <p className="text-xs text-muted-foreground">
                Pearson coefficients across measurement channels. Strong negative correlations often reveal a
                shared physical mechanism rather than two independent problems.
              </p>
            </CardHeader>
            <CardContent>
              <CorrelationMatrix cells={data?.correlation ?? []} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {error ? (
        <EmptyState
          title="Analytics could not be loaded"
          description="The aggregation service did not respond. Retry, or narrow the date range."
          action={{ label: 'Retry', onClick: () => void refetch() }}
        />
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function ChannelSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: MeasurementType;
  onChange: (value: MeasurementType) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="label-meta whitespace-nowrap">{label}</span>
      <Select value={value} onValueChange={(next) => onChange(next as MeasurementType)}>
        <SelectTrigger size="sm" className="w-40">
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
    </div>
  );
}

function PerformanceTable({
  rows,
  isLoading,
}: {
  rows: ComponentPerformanceRow[];
  isLoading: boolean;
}) {
  const columns: DataTableColumn<ComponentPerformanceRow>[] = [
    {
      id: 'componentType',
      header: 'Type',
      sortable: true,
      locked: true,
      primary: true,
      cell: (row) => <span className="text-xs font-medium">{row.componentType}</span>,
    },
    { id: 'count', header: 'Count', numeric: true, width: 'w-20', cell: (row) => formatInteger(row.count) },
    {
      id: 'averageHealth',
      header: 'Mean health',
      numeric: true,
      width: 'w-36',
      cell: (row) => <HealthScore value={row.averageHealth} variant="bar" />,
    },
    {
      id: 'averageRisk',
      header: 'Mean risk',
      numeric: true,
      width: 'w-28',
      cell: (row) => <RiskBadge score={row.averageRisk} showScore />,
    },
    {
      id: 'failureRate',
      header: 'Failure rate',
      numeric: true,
      width: 'w-28',
      cell: (row) => (
        <span className={row.failureRate > 0.1 ? 'font-semibold text-critical' : undefined}>
          {formatPercent(row.failureRate, { fraction: true, precision: 1 })}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.componentType}
      isLoading={isLoading}
      columnControl={false}
      responsiveCards={false}
      caption="Aggregate performance by component type."
      emptyTitle="No component data in this period"
    />
  );
}

function LotComparisonTable({ rows, isLoading }: { rows: LotComparisonRow[]; isLoading: boolean }) {
  const columns: DataTableColumn<LotComparisonRow>[] = [
    {
      id: 'lotNumber',
      header: 'Lot',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-32',
      cell: (row) => <span className="ident-sm font-semibold">{row.lotNumber}</span>,
    },
    { id: 'product', header: 'Product', sortable: true, cell: (row) => <span className="text-xs">{row.product}</span> },
    {
      id: 'healthScore',
      header: 'Health',
      sortable: true,
      width: 'w-36',
      cell: (row) => <HealthScore value={row.healthScore} variant="bar" />,
    },
    {
      id: 'riskScore',
      header: 'Risk',
      sortable: true,
      width: 'w-28',
      cell: (row) => <RiskBadge score={row.riskScore} showScore />,
    },
    {
      id: 'yieldPercent',
      header: 'Yield',
      sortable: true,
      numeric: true,
      width: 'w-24',
      cell: (row) => formatPercent(row.yieldPercent, { precision: 1 }),
    },
    {
      id: 'anomalyCount',
      header: 'Anomalies',
      sortable: true,
      numeric: true,
      width: 'w-24',
      cell: (row) => formatInteger(row.anomalyCount),
    },
    {
      id: 'componentCount',
      header: 'Components',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (row) => formatInteger(row.componentCount),
    },
    {
      id: 'predictionConfidence',
      header: 'Confidence',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (row) => formatPercent(row.predictionConfidence, { fraction: true }),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.lotId}
      isLoading={isLoading}
      caption="Side-by-side comparison of every lot in the selected period."
      emptyTitle="No lots in this period"
    />
  );
}

function FailurePatternList({
  patterns,
  isLoading,
}: {
  patterns: FailurePattern[];
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pattern detail</CardTitle>
        <p className="text-xs text-muted-foreground">
          Mean time to failure and the channel that signals each mechanism first.
        </p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-72" />
        ) : patterns.length === 0 ? (
          <EmptyState title="No failure patterns" size="sm" />
        ) : (
          <ul className="divide-y divide-border">
            {patterns.map((pattern) => (
              <li key={pattern.mode} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-xs font-medium">{pattern.mode}</span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {formatPercent(pattern.share, { fraction: true, precision: 1 })}
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-2xs text-muted-foreground">
                  <span>{formatInteger(pattern.occurrences)} components</span>
                  <span>MTTF {formatInteger(pattern.averageTimeToFailureHours)} h</span>
                  <span>Signals on {MEASUREMENT_CATALOG[pattern.primaryChannel].label.toLowerCase()}</span>
                </p>
                {pattern.affectedLots.length > 0 ? (
                  <p className="mt-1 flex flex-wrap gap-1">
                    {pattern.affectedLots.map((lot) => (
                      <Badge key={lot} variant="outline" size="sm">
                        {lot}
                      </Badge>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function CorrelationMatrix({
  cells,
}: {
  cells: { x: MeasurementType; y: MeasurementType; coefficient: number }[];
}) {
  const channels = Array.from(new Set(cells.map((cell) => cell.x)));

  return (
    <Heatmap
      cells={cells.map((cell) => ({
        row: MEASUREMENT_CATALOG[cell.y].label,
        column: MEASUREMENT_CATALOG[cell.x].label,
        value: cell.coefficient,
        // Diverging ramp: blue for positive, red for negative, near-neutral at 0.
        color:
          cell.coefficient > 0
            ? `hsl(var(--chart-1) / ${0.18 + Math.abs(cell.coefficient) * 0.75})`
            : `hsl(var(--critical) / ${0.18 + Math.abs(cell.coefficient) * 0.75})`,
      }))}
      rows={channels.map((channel) => MEASUREMENT_CATALOG[channel].label)}
      columns={channels.map((channel) => MEASUREMENT_CATALOG[channel].label)}
      rowLabel="Channel"
      columnLabel="Correlation"
      valueFormatter={(value) => value.toFixed(2)}
      caption="Pearson correlation coefficients between measurement channels."
      cellHeight={38}
      legend={[
        { label: 'Strong positive', color: 'hsl(var(--chart-1) / 0.9)' },
        { label: 'Weak', color: 'hsl(var(--chart-1) / 0.25)' },
        { label: 'Strong negative', color: 'hsl(var(--critical) / 0.9)' },
      ]}
    />
  );
}
