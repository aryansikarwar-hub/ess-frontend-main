import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import { PageHeader, MetaItem, MetaStrip } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MetricCard } from '@/components/common/MetricCard';
import { PageSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { LineChart } from '@/components/charts/LineChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import { ModelBadge } from '@/components/ai/ModelBadge';
import { ExplainabilityPanel } from '@/components/ai/ExplainabilityPanel';
import { useAnomaly, useUpdateAnomalyStatus } from '@/hooks/useAnomalies';
import { useExplainability } from '@/hooks/useComponents';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { formatDate, formatDateTime, formatRelative } from '@/utils/dateUtils';

/**
 * Full-page anomaly view.
 *
 * The drawer covers triage; this page is what gets linked into an investigation
 * or a report, so it stands alone with the component's explainability alongside
 * the detection itself.
 */
export default function AnomalyDetails() {
  const { anomalyId = '' } = useParams();
  const navigate = useNavigate();

  const anomaly = useAnomaly(anomalyId);
  const explainability = useExplainability(anomaly.data?.componentId);
  const updateStatus = useUpdateAnomalyStatus();

  if (anomaly.isLoading) return <PageSkeleton />;
  if (anomaly.isError || !anomaly.data) {
    return <ErrorState error={anomaly.error} onRetry={() => void anomaly.refetch()} />;
  }

  const record = anomaly.data;
  const descriptor = MEASUREMENT_CATALOG[record.channel];

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/anomalies')} className="-ml-2">
        <ArrowLeft aria-hidden="true" />
        All anomalies
      </Button>

      <PageHeader
        title={record.anomalyId}
        subtitle={record.summary}
        meta={
          <>
            <StatusBadge kind="severity" value={record.severity} />
            <StatusBadge kind="anomaly" value={record.status} />
            <ModelBadge model={{ name: record.model, version: record.modelVersion }} />
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              loading={updateStatus.isPending}
              onClick={() => updateStatus.mutate({ id: record.anomalyId, status: 'resolved' })}
            >
              Mark resolved
            </Button>
            <Button size="sm" asChild>
              <Link to={`/investigations?anomaly=${record.anomalyId}`}>
                <ClipboardList aria-hidden="true" />
                Create investigation
              </Link>
            </Button>
          </>
        }
      >
        <MetaStrip>
          <MetaItem
            label="Component"
            value={
              <Link
                to={`/components/${record.componentId}`}
                className="font-mono text-primary hover:underline"
              >
                {record.componentId}
              </Link>
            }
          />
          <MetaItem label="Type" value={record.componentType} />
          <MetaItem
            label="Lot"
            value={
              <Link to={`/lots/${record.lotId}`} className="text-primary hover:underline">
                {record.lotNumber}
              </Link>
            }
          />
          <MetaItem label="Channel" value={descriptor.label} />
          <MetaItem label="Detected" value={formatDateTime(record.detectedAt)} />
          <MetaItem label="Assigned to" value={record.assignedTo ?? 'Unassigned'} />
        </MetaStrip>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Detector score"
          value={record.score.toFixed(2)}
          intent="critical"
          context={`Threshold ${record.threshold.toFixed(2)}`}
        />
        <MetricCard
          label="Actual reading"
          value={`${record.reading.actual} ${record.reading.unit}`}
          intent="critical"
          context={`Expected ${record.reading.expectedMin}–${record.reading.expectedMax} ${record.reading.unit}`}
        />
        <MetricCard
          label="Deviation"
          value={`${record.reading.deviationSigma}σ`}
          intent="critical"
          context={`${record.reading.deviationPercent}% from expected`}
        />
        <Card className="p-3.5">
          <ConfidenceIndicator value={record.confidence} />
          <p className="mt-2 text-xs text-muted-foreground">
            Detected {formatRelative(record.detectedAt)}
          </p>
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{descriptor.label} context</CardTitle>
            <p className="text-xs text-muted-foreground">
              The 24 hours surrounding the detection, against the specification window.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <LineChart
              data={record.context}
              xKey="timestamp"
              height={280}
              xTickFormatter={(value) => formatDate(String(value), 'HH:mm')}
              labelFormatter={(value) => formatDateTime(String(value))}
              valueFormatter={(value) => `${Number(value).toFixed(descriptor.precision)} ${descriptor.unit}`}
              referenceLines={[
                { value: record.reading.expectedMax, label: 'USL', color: CHART_COLORS.critical },
                { value: record.reading.expectedMin, label: 'LSL', color: CHART_COLORS.critical },
              ]}
              series={[
                { key: 'value', label: 'Reading', color: CHART_COLORS.primary, showDots: true },
                {
                  key: 'expected',
                  label: 'Expected',
                  color: CHART_COLORS.muted,
                  dashed: true,
                  strokeWidth: 1.25,
                },
              ]}
              description={`Measurement context around ${record.anomalyId}.`}
            />

            <Separator />

            <div>
              <h3 className="text-xs font-semibold">Detector explanation</h3>
              <p className="mt-1.5 rounded-md border border-ai-border bg-ai-soft/60 p-2.5 text-xs leading-relaxed">
                {record.explanation}
              </p>
            </div>
          </CardContent>
        </Card>

        <ExplainabilityPanel
          data={explainability.data}
          isLoading={explainability.isLoading}
          error={explainability.error}
        />
      </div>
    </div>
  );
}
