import * as React from 'react';
import { BrainCircuit, GitBranch, Rocket, Waves } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabCount } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { LineChart } from '@/components/charts/LineChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { useDriftSignals, useModels, usePromoteModel, useTrainingRuns } from '@/hooks/useMlops';
import { usePermission } from '@/hooks/useAuth';
import type { DriftSignal, ModelVersion, RegisteredModel, TrainingRun } from '@/types/mlops';
import { MODEL_TASK_LABELS } from '@/types/mlops';
import { formatDate, formatDateTime, formatRelative } from '@/utils/dateUtils';
import { formatInteger, formatLatency, formatPercent, titleCase } from '@/utils/formatting';

const STAGE_VARIANT: Record<string, 'healthy' | 'info' | 'ai' | 'muted'> = {
  production: 'healthy',
  staging: 'info',
  shadow: 'ai',
  archived: 'muted',
};

const DRIFT_VARIANT: Record<DriftSignal['status'], 'healthy' | 'warning' | 'critical'> = {
  stable: 'healthy',
  watch: 'warning',
  drifting: 'critical',
};

/**
 * Model registry and operations.
 *
 * A predictive platform is only as trustworthy as the models behind it, so this
 * screen exists to answer three questions an auditor will eventually ask: which
 * version produced this number, how well does it actually perform, and is the
 * data still shaped the way it was at training time.
 */
export default function ModelRegistry() {
  const models = useModels();
  const drift = useDriftSignals();
  const runs = useTrainingRuns();
  const promote = usePromoteModel();
  const canPromote = usePermission('mlops:promote');

  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [promoting, setPromoting] = React.useState<{ model: RegisteredModel; version: ModelVersion } | null>(
    null,
  );

  const productionCount = (models.data ?? []).filter((model) => model.productionVersion).length;
  const drifting = (drift.data ?? []).filter((signal) => signal.status === 'drifting');
  const runningJobs = (runs.data ?? []).filter((run) => run.status === 'running' || run.status === 'queued');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Model Registry"
        subtitle="Versions, performance, drift and training runs for every model serving the platform."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Registered models"
          value={models.data?.length ?? 0}
          icon={BrainCircuit}
          intent="ai"
          context={`${productionCount} serving production traffic`}
        />
        <MetricCard
          label="Versions"
          value={(models.data ?? []).reduce((sum, model) => sum + model.versionCount, 0)}
          icon={GitBranch}
          context="Across all registered models"
        />
        <MetricCard
          label="Drift signals"
          value={drifting.length}
          icon={Waves}
          intent={drifting.length > 0 ? 'critical' : 'healthy'}
          context={drifting.length > 0 ? 'Above threshold — review required' : 'All features within tolerance'}
        />
        <MetricCard
          label="Training runs"
          value={runs.data?.length ?? 0}
          icon={Rocket}
          context={`${runningJobs.length} queued or running`}
        />
      </div>

      <Tabs defaultValue="models">
        <TabsList>
          <TabsTrigger value="models">
            Models
            <TabCount>{models.data?.length ?? 0}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="drift">
            Drift
            <TabCount>{drift.data?.length ?? 0}</TabCount>
          </TabsTrigger>
          <TabsTrigger value="runs">
            Training Runs
            <TabCount>{runs.data?.length ?? 0}</TabCount>
          </TabsTrigger>
        </TabsList>

        {/* Models ---------------------------------------------------------- */}
        <TabsContent value="models" className="mt-4 space-y-3">
          {models.isLoading ? (
            <CardSkeleton lines={6} />
          ) : (models.data ?? []).length === 0 ? (
            <EmptyState icon={BrainCircuit} title="No models registered" />
          ) : (
            (models.data ?? []).map((model) => (
              <Card key={model.id}>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CardTitle as="h2" className="font-mono">
                        {model.name}
                      </CardTitle>
                      <Badge variant="ai" size="sm">
                        {MODEL_TASK_LABELS[model.task]}
                      </Badge>
                      {model.productionVersion ? (
                        <Badge variant="healthy" size="sm">
                          {model.productionVersion} in production
                        </Badge>
                      ) : (
                        <Badge variant="warning" size="sm">
                          No production version
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
                      {model.description}
                    </p>
                    <p className="mt-1 text-2xs text-muted-foreground">
                      Owner {model.owner} · updated {formatRelative(model.updatedAt)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpanded((current) => (current === model.id ? null : model.id))}
                    aria-expanded={expanded === model.id}
                  >
                    {expanded === model.id ? 'Hide versions' : `${model.versionCount} versions`}
                  </Button>
                </CardHeader>

                {expanded === model.id ? (
                  <CardContent>
                    <VersionTable
                      model={model}
                      canPromote={canPromote}
                      onPromote={(version) => setPromoting({ model, version })}
                    />
                  </CardContent>
                ) : null}
              </Card>
            ))
          )}
        </TabsContent>

        {/* Drift ----------------------------------------------------------- */}
        <TabsContent value="drift" className="mt-4 space-y-3">
          <div className="grid gap-3 xl:grid-cols-2">
            {(drift.data ?? []).map((signal) => (
              <Card key={signal.id}>
                <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                  <div className="min-w-0">
                    <CardTitle className="truncate">
                      {titleCase(signal.kind)} drift
                      {signal.feature ? (
                        <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground">
                          {signal.feature}
                        </span>
                      ) : null}
                    </CardTitle>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {signal.modelName} · detected {formatRelative(signal.detectedAt)}
                    </p>
                  </div>
                  <Badge variant={DRIFT_VARIANT[signal.status]} size="sm">
                    {titleCase(signal.status)}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="label-meta">{signal.metric}</p>
                      <p
                        className={cn(
                          'mt-0.5 text-2xl font-semibold leading-none tabular-nums',
                          signal.status === 'drifting' ? 'text-critical' : 'text-foreground',
                        )}
                      >
                        {signal.value.toFixed(3)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="label-meta">Threshold</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums">{signal.threshold.toFixed(2)}</p>
                    </div>
                  </div>

                  <Progress
                    value={(signal.value / signal.threshold) * 100}
                    intent={signal.status === 'drifting' ? 'critical' : signal.status === 'watch' ? 'warning' : 'healthy'}
                    label={`${signal.metric} against threshold`}
                  />

                  <LineChart
                    data={signal.history}
                    xKey="date"
                    height={140}
                    xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
                    labelFormatter={(value) => formatDate(String(value), 'd MMM yyyy')}
                    valueFormatter={(value) => Number(value).toFixed(3)}
                    referenceLines={[
                      { value: signal.threshold, label: 'Threshold', color: CHART_COLORS.critical },
                    ]}
                    series={[{ key: 'value', label: signal.metric, color: CHART_COLORS.violet }]}
                    description={`${signal.metric} for ${signal.modelName} over the last 21 days.`}
                  />

                  {signal.status === 'drifting' ? (
                    <p className="rounded-md border border-critical/25 bg-critical-soft px-2.5 py-2 text-2xs leading-relaxed">
                      This feature's distribution has moved materially since training. Predictions remain
                      served, but their calibration should be treated as suspect until the model is retrained.
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Training runs ---------------------------------------------------- */}
        <TabsContent value="runs" className="mt-4">
          <TrainingRunTable runs={runs.data ?? []} isLoading={runs.isLoading} />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(promoting)}
        onOpenChange={(open) => !open && setPromoting(null)}
        title="Promote to production?"
        description={
          promoting
            ? `${promoting.model.name} ${promoting.version.version} will begin serving every prediction immediately, and the current production version will be archived. This is recorded in the audit trail.`
            : ''
        }
        confirmLabel="Promote"
        destructive
        loading={promote.isPending}
        onConfirm={() => {
          if (promoting) {
            promote.mutate({ modelId: promoting.model.id, version: promoting.version.version });
          }
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function VersionTable({
  model,
  canPromote,
  onPromote,
}: {
  model: RegisteredModel;
  canPromote: boolean;
  onPromote: (version: ModelVersion) => void;
}) {
  const columns: DataTableColumn<ModelVersion>[] = [
    {
      id: 'version',
      header: 'Version',
      locked: true,
      primary: true,
      width: 'w-36',
      cell: (row) => (
        <span className="flex items-center gap-1.5">
          <span className="ident-sm font-semibold">{row.version}</span>
          <Badge variant={STAGE_VARIANT[row.stage] ?? 'muted'} size="sm">
            {titleCase(row.stage)}
          </Badge>
        </span>
      ),
    },
    {
      id: 'algorithm',
      header: 'Algorithm',
      cell: (row) => <span className="text-xs">{row.algorithm}</span>,
    },
    {
      id: 'accuracy',
      header: 'Accuracy',
      numeric: true,
      width: 'w-24',
      cell: (row) =>
        row.metrics.accuracy === null ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          formatPercent(row.metrics.accuracy, { fraction: true, precision: 1 })
        ),
    },
    {
      id: 'f1',
      header: 'F1',
      numeric: true,
      width: 'w-20',
      cell: (row) => (row.metrics.f1 === null ? <span className="text-muted-foreground">—</span> : row.metrics.f1.toFixed(3)),
    },
    {
      id: 'mae',
      header: 'MAE',
      numeric: true,
      width: 'w-20',
      cell: (row) => (row.metrics.mae === null ? <span className="text-muted-foreground">—</span> : row.metrics.mae.toFixed(2)),
    },
    {
      id: 'rmse',
      header: 'RMSE',
      numeric: true,
      width: 'w-20',
      hiddenByDefault: true,
      cell: (row) => (row.metrics.rmse === null ? <span className="text-muted-foreground">—</span> : row.metrics.rmse.toFixed(2)),
    },
    {
      id: 'inferenceLatencyMs',
      header: 'Latency',
      numeric: true,
      width: 'w-24',
      cell: (row) => formatLatency(row.metrics.inferenceLatencyMs),
    },
    {
      id: 'datasetRows',
      header: 'Rows',
      numeric: true,
      width: 'w-28',
      hiddenByDefault: true,
      cell: (row) => formatInteger(row.datasetRows),
    },
    {
      id: 'trainedAt',
      header: 'Trained',
      width: 'w-28',
      cell: (row) => <span className="text-xs">{formatRelative(row.trainedAt)}</span>,
    },
    {
      id: 'actions',
      header: '',
      width: 'w-28',
      hideOnMobile: true,
      cell: (row) =>
        row.stage === 'production' ? (
          <span className="text-2xs text-muted-foreground">Serving</span>
        ) : canPromote && row.stage !== 'archived' ? (
          <Button size="xs" variant="outline" onClick={() => onPromote(row)}>
            Promote
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        rows={model.versions}
        rowKey={(row) => row.id}
        columnControl={false}
        caption={`Versions of ${model.name} with their metrics and deployment stage.`}
        emptyTitle="No versions"
      />

      <Separator />

      <ul className="space-y-1.5">
        {model.versions.map((version) => (
          <li key={version.id} className="flex gap-2 text-2xs leading-relaxed">
            <span className="shrink-0 font-mono font-semibold">{version.version}</span>
            <span className="text-muted-foreground">{version.notes}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrainingRunTable({ runs, isLoading }: { runs: TrainingRun[]; isLoading: boolean }) {
  const columns: DataTableColumn<TrainingRun>[] = [
    {
      id: 'runId',
      header: 'Run ID',
      locked: true,
      width: 'w-36',
      cell: (row) => <span className="ident-sm font-semibold">{row.runId}</span>,
    },
    {
      id: 'modelName',
      header: 'Model',
      primary: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="ident-sm truncate">{row.modelName}</p>
          <p className="truncate text-2xs text-muted-foreground">{row.version}</p>
        </div>
      ),
    },
    {
      id: 'trigger',
      header: 'Trigger',
      width: 'w-32',
      cell: (row) => (
        <Badge variant={row.trigger === 'drift-detected' ? 'warning' : 'muted'} size="sm">
          {titleCase(row.trigger)}
        </Badge>
      ),
    },
    {
      id: 'triggeredBy',
      header: 'By',
      width: 'w-36',
      cell: (row) => <span className="text-xs">{row.triggeredBy}</span>,
    },
    {
      id: 'datasetRows',
      header: 'Rows',
      numeric: true,
      width: 'w-28',
      cell: (row) => formatInteger(row.datasetRows),
    },
    {
      id: 'durationMinutes',
      header: 'Duration',
      numeric: true,
      width: 'w-24',
      cell: (row) => (row.durationMinutes === null ? '—' : `${row.durationMinutes} min`),
    },
    {
      id: 'startedAt',
      header: 'Started',
      width: 'w-36',
      cell: (row) => (
        <span className="text-xs" title={formatDateTime(row.startedAt)}>
          {formatRelative(row.startedAt)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      width: 'w-32',
      cell: (row) => (
        <Badge
          variant={
            row.status === 'succeeded'
              ? 'healthy'
              : row.status === 'failed'
                ? 'critical'
                : row.status === 'running'
                  ? 'info'
                  : 'muted'
          }
          size="sm"
        >
          {titleCase(row.status)}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={runs}
      rowKey={(row) => row.id}
      isLoading={isLoading}
      caption="Training runs with their trigger, dataset size, duration and outcome."
      emptyTitle="No training runs"
      emptyDescription="Runs appear here when a model is retrained, either on schedule or in response to detected drift."
    />
  );
}
