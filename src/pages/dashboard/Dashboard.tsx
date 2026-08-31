import { useNavigate } from 'react-router-dom';
import { RefreshCw, Radio } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { KPICard } from '@/components/dashboard/KPICard';
import { RiskDistribution } from '@/components/dashboard/RiskDistribution';
import { RiskHeatmap } from '@/components/dashboard/RiskHeatmap';
import { HealthTrendChart } from '@/components/dashboard/HealthTrendChart';
import { AnomalyChart } from '@/components/dashboard/AnomalyChart';
import { PredictionChart } from '@/components/dashboard/PredictionChart';
import { RecentAlerts } from '@/components/dashboard/RecentAlerts';
import { AIInsights } from '@/components/dashboard/AIInsights';
import { KpiGridSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { useDashboard, useLotHeatmap, useRecentAlerts } from '@/hooks/useDashboard';
import { usePrediction } from '@/hooks/usePredictions';
import { useRealtime } from '@/hooks/useRealtime';
import { useAuthStore } from '@/stores/authStore';
import { formatDateTime } from '@/utils/dateUtils';
import type { KpiId } from '@/types/dashboard';

/** Each KPI drills through to the screen that explains it. */
const KPI_DESTINATIONS: Record<KpiId, string> = {
  'total-lots': '/lots',
  'active-components': '/components',
  'high-risk-components': '/components?risk=high,critical',
  'anomalies-detected': '/anomalies',
  'prediction-accuracy': '/mlops',
  'system-health': '/admin/system-health',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const dashboard = useDashboard();
  const alerts = useRecentAlerts();
  const heatmap = useLotHeatmap();
  const { state: realtimeState } = useRealtime();

  // The headline forecast is the worst component in the fleet — the one whose
  // trajectory actually needs a decision today.
  const focusPrediction = usePrediction('COMP-PRES-4012');

  const refreshing = dashboard.isFetching || alerts.isFetching;

  if (dashboard.isError && !dashboard.data) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Predictive Intelligence Overview"
          subtitle="Real-time health, risk and predictive analytics across ESS operations."
        />
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Predictive Intelligence Overview"
        subtitle="Real-time health, risk and predictive analytics across ESS operations."
        meta={
          realtimeState === 'open' || realtimeState === 'simulated' ? (
            <Tooltip
              content={
                realtimeState === 'simulated'
                  ? 'Running on simulated events. Set VITE_WS_URL to connect the live channel.'
                  : 'Connected to the live measurement and alert channel.'
              }
            >
              <Badge variant="healthy" size="sm" className="gap-1">
                <Radio className="size-3 animate-pulse" aria-hidden="true" />
                Live
              </Badge>
            </Tooltip>
          ) : null
        }
        actions={
          <>
            <span className="hidden text-2xs text-muted-foreground sm:inline">
              Updated {dashboard.data ? formatDateTime(dashboard.data.generatedAt) : '—'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void dashboard.refetch();
                void alerts.refetch();
              }}
              loading={refreshing}
            >
              <RefreshCw aria-hidden="true" />
              Refresh
            </Button>
          </>
        }
      />

      {user ? (
        <p className="text-sm text-muted-foreground">
          Good to see you, {user.name.split(' ')[0]}.{' '}
          {dashboard.data
            ? `${dashboard.data.insights.length} model findings are waiting on an engineering decision.`
            : ''}
        </p>
      ) : null}

      {/* KPIs */}
      {dashboard.isLoading ? (
        <KpiGridSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {dashboard.data?.kpis.map((kpi) => (
            <KPICard key={kpi.id} kpi={kpi} onClick={() => navigate(KPI_DESTINATIONS[kpi.id])} />
          ))}
        </div>
      )}

      {/* Forecast + insights: the two panels that make this an AI platform
          rather than a reporting dashboard, so they take the top row. */}
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <PredictionChart
          prediction={focusPrediction.data}
          isLoading={focusPrediction.isLoading}
          error={focusPrediction.error}
          title="Prediction Timeline — highest risk component"
        />
        <AIInsights
          insights={dashboard.data?.insights}
          isLoading={dashboard.isLoading}
          error={dashboard.error}
          onRetry={() => void dashboard.refetch()}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <HealthTrendChart
          data={dashboard.data?.healthTrend}
          isLoading={dashboard.isLoading}
          error={dashboard.error}
        />
        <AnomalyChart
          data={dashboard.data?.anomalyTrend}
          isLoading={dashboard.isLoading}
          error={dashboard.error}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <RiskDistribution
          buckets={dashboard.data?.riskDistribution ?? []}
          isLoading={dashboard.isLoading}
          error={dashboard.error}
        />
        <RecentAlerts
          alerts={alerts.data}
          isLoading={alerts.isLoading}
          error={alerts.error}
          onRetry={() => void alerts.refetch()}
        />
      </div>

      <RiskHeatmap
        cells={heatmap.data}
        isLoading={heatmap.isLoading}
        error={heatmap.error}
        onRetry={() => void heatmap.refetch()}
      />
    </div>
  );
}
