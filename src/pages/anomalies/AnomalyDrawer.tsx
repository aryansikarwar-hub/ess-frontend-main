import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { LineChart } from '@/components/charts/LineChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import { ModelBadge } from '@/components/ai/ModelBadge';
import { useAnomaly, useUpdateAnomalyStatus } from '@/hooks/useAnomalies';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { formatDate, formatDateTime, formatRelative } from '@/utils/dateUtils';

export interface AnomalyDrawerProps {
  anomalyId: string | null;
  onOpenChange: (open: boolean) => void;
  onOpenFullPage?: (anomalyId: string) => void;
}

/**
 * Anomaly detail drawer.
 *
 * Opens over the list so triage does not lose the user's place in a
 * thousand-row table. Everything needed for a keep-or-dismiss decision is here:
 * the raw reading against its expected range, the deviation in sigma, the
 * detector's own explanation and the surrounding measurement context.
 */
export function AnomalyDrawer({ anomalyId, onOpenChange, onOpenFullPage }: AnomalyDrawerProps) {
  const { data, isLoading, error, refetch } = useAnomaly(anomalyId ?? undefined);
  const updateStatus = useUpdateAnomalyStatus();

  return (
    <Dialog open={Boolean(anomalyId)} onOpenChange={onOpenChange}>
      <SheetContent width="w-full sm:max-w-2xl" className="p-0">
        {isLoading ? (
          <div className="p-4">
            <CardSkeleton lines={8} />
          </div>
        ) : error ? (
          <div className="p-4">
            <ErrorState error={error} onRetry={() => void refetch()} />
          </div>
        ) : data ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge kind="severity" value={data.severity} />
                <StatusBadge kind="anomaly" value={data.status} />
                <ModelBadge model={{ name: data.model, version: data.modelVersion }} size="sm" />
              </div>
              <DialogTitle className="font-mono">{data.anomalyId}</DialogTitle>
              <DialogDescription>
                Detected {formatRelative(data.detectedAt)} on{' '}
                <Link
                  to={`/components/${data.componentId}`}
                  className="font-mono font-medium text-primary hover:underline"
                >
                  {data.componentId}
                </Link>{' '}
                in {data.lotNumber}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="space-y-5">
              {/* Reading */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold">Raw measurement</h3>

                <div className="rounded-md border border-border bg-surface-sunken p-3">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="label-meta">Actual value</p>
                      <p className="mt-0.5 text-2xl font-semibold leading-none tabular-nums text-critical">
                        {data.reading.actual}
                        <span className="ml-1 text-sm font-medium text-muted-foreground">
                          {data.reading.unit}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="label-meta">Expected range</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums">
                        {data.reading.expectedMin} – {data.reading.expectedMax} {data.reading.unit}
                      </p>
                    </div>
                  </div>

                  {/* Position of the reading inside/outside the spec window. */}
                  <SpecBar
                    min={data.reading.expectedMin}
                    max={data.reading.expectedMax}
                    value={data.reading.actual}
                  />

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                    <Stat
                      label="Deviation"
                      value={`${data.reading.deviation > 0 ? '+' : ''}${data.reading.deviation} ${data.reading.unit}`}
                      intent="critical"
                    />
                    <Stat label="Deviation %" value={`${data.reading.deviationPercent}%`} intent="critical" />
                    <Stat label="Sigma" value={`${data.reading.deviationSigma}σ`} intent="critical" />
                    <Stat label="Cycle" value={String(data.reading.cycle)} />
                  </dl>
                </div>
              </section>

              <Separator />

              {/* Score + confidence */}
              <section className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="label-meta">Detector score</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold leading-none tabular-nums text-critical">
                      {data.score.toFixed(2)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      threshold {data.threshold.toFixed(2)}
                    </span>
                  </div>
                </div>
                <ConfidenceIndicator value={data.confidence} />
              </section>

              <Separator />

              {/* Explanation */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold">Why this was flagged</h3>
                <p className="rounded-md border border-ai-border bg-ai-soft/60 p-2.5 text-xs leading-relaxed">
                  {data.explanation}
                </p>
              </section>

              {/* Context */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold">
                  {MEASUREMENT_CATALOG[data.channel].label} in the 24 hours around detection
                </h3>
                <LineChart
                  data={data.context}
                  xKey="timestamp"
                  height={200}
                  xTickFormatter={(value) => formatDate(String(value), 'HH:mm')}
                  labelFormatter={(value) => formatDateTime(String(value))}
                  valueFormatter={(value) =>
                    `${Number(value).toFixed(MEASUREMENT_CATALOG[data.channel].precision)} ${data.reading.unit}`
                  }
                  referenceLines={[
                    { value: data.reading.expectedMax, label: 'USL', color: CHART_COLORS.critical },
                    { value: data.reading.expectedMin, label: 'LSL', color: CHART_COLORS.critical },
                  ]}
                  series={[
                    { key: 'value', label: 'Reading', color: CHART_COLORS.primary, showDots: true },
                    { key: 'expected', label: 'Expected', color: CHART_COLORS.muted, dashed: true, strokeWidth: 1.25 },
                  ]}
                  description={`Measurement context around the ${data.anomalyId} detection.`}
                />
              </section>

              {data.relatedAnomalyIds.length > 0 ? (
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold">Other detections on this component</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {data.relatedAnomalyIds.map((related) => (
                      <li key={related}>
                        <Link
                          to={`/anomalies/${related}`}
                          className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-2xs transition-colors hover:bg-accent"
                        >
                          {related}
                          <ExternalLink className="size-2.5" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </DialogBody>

            <DialogFooter className="sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  loading={updateStatus.isPending}
                  onClick={() => updateStatus.mutate({ id: data.anomalyId, status: 'investigating' })}
                >
                  Start investigating
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateStatus.mutate({ id: data.anomalyId, status: 'false-positive' })}
                >
                  Mark false positive
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="ghost" asChild>
                  <Link to={`/investigations?anomaly=${data.anomalyId}`}>
                    <ClipboardList aria-hidden="true" />
                    Create case
                  </Link>
                </Button>
                {onOpenFullPage ? (
                  <Button size="sm" onClick={() => onOpenFullPage(data.anomalyId)}>
                    Full detail
                    <ArrowUpRight aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </DialogFooter>
          </>
        ) : null}
      </SheetContent>
    </Dialog>
  );
}

/**
 * Where the reading sits relative to its spec window. The window is drawn at a
 * fixed 60% of the width so an excursion always has room to show outside it.
 */
function SpecBar({ min, max, value }: { min: number; max: number; value: number }) {
  const span = max - min || 1;
  const padded = { low: min - span * 0.33, high: max + span * 0.33 };
  const scale = (input: number) =>
    Math.max(0, Math.min(100, ((input - padded.low) / (padded.high - padded.low)) * 100));

  return (
    <div className="mt-3">
      <div className="relative h-2 w-full rounded-full bg-critical/15">
        <div
          className="absolute inset-y-0 rounded-full bg-healthy/35"
          style={{ left: `${scale(min)}%`, width: `${scale(max) - scale(min)}%` }}
          aria-hidden="true"
        />
        <div
          className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-critical"
          style={{ left: `${scale(value)}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-1 flex justify-between text-2xs tabular-nums text-muted-foreground">
        <span>{min}</span>
        <span className="font-semibold text-critical">{value}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  intent,
}: {
  label: string;
  value: string;
  intent?: 'critical';
}) {
  return (
    <div className="min-w-0">
      <dt className="label-meta">{label}</dt>
      <dd className={cn('truncate text-sm font-semibold tabular-nums', intent === 'critical' && 'text-critical')}>
        {value}
      </dd>
    </div>
  );
}
