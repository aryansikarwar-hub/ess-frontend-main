import { Activity, AlertTriangle, Cpu, Gauge, MemoryStick, RefreshCw, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { PageSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Sparkline } from '@/components/charts/Sparkline';
import { AuditTrail } from '@/components/audit/AuditTrail';
import { useSystemHealth, useAuditTrail } from '@/hooks/useSystemHealth';
import { useRealtime } from '@/hooks/useRealtime';
import type { ServiceHealth } from '@/types/system';
import { formatDateTime, formatRelative } from '@/utils/dateUtils';
import { formatInteger, formatLatency, formatPercent } from '@/utils/formatting';
import { average } from '@/utils/collections';

/**
 * Platform service health.
 *
 * Ordered so the failing thing is unmissable: overall posture, then a card per
 * service, then the audit trail. Resource bars turn amber at 70% and red at
 * 85% — the point at which p95 latency starts moving, not the point at which
 * the process dies.
 */
export default function SystemHealth() {
  const health = useSystemHealth();
  const audit = useAuditTrail({ pageSize: 6 });
  const { state: realtimeState } = useRealtime();

  if (health.isLoading) return <PageSkeleton />;
  if (health.isError || !health.data) {
    return <ErrorState error={health.error} onRetry={() => void health.refetch()} />;
  }

  const data = health.data;
  const degraded = data.services.filter((service) => service.status !== 'operational');
  const meanLatency = average(data.services.map((service) => service.latencyMs));
  const totalRequests = data.services.reduce((sum, service) => sum + service.requestsPerMinute, 0);
  const meanUptime = average(data.services.map((service) => service.uptimePercent));

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Health"
        subtitle="Live status, latency and resource usage for every service behind the platform."
        meta={<StatusBadge kind="service" value={data.status} />}
        actions={
          <>
            <span className="hidden text-2xs text-muted-foreground sm:inline">
              Checked {formatRelative(data.checkedAt)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void health.refetch()}
              loading={health.isFetching}
            >
              <RefreshCw aria-hidden="true" />
              Refresh
            </Button>
          </>
        }
      />

      {degraded.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-warning">
                {degraded.length} service{degraded.length === 1 ? '' : 's'} degraded
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                {degraded.map((service) => service.name).join(', ')} —{' '}
                predictions and dashboards remain available, but inference latency and refresh intervals may
                be longer than usual.
              </p>
            </div>
          </div>
          {data.lastIncidentAt ? (
            <span className="shrink-0 text-2xs text-muted-foreground">
              Last incident {formatRelative(data.lastIncidentAt)}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Services"
          value={data.services.length}
          icon={Gauge}
          intent={degraded.length === 0 ? 'healthy' : 'warning'}
          context={`${data.services.length - degraded.length} operational · ${degraded.length} degraded`}
        />
        <MetricCard
          label="Mean p95 latency"
          value={formatLatency(meanLatency)}
          icon={Timer}
          intent={meanLatency > 250 ? 'warning' : 'healthy'}
          context="Across all services"
        />
        <MetricCard
          label="Requests / min"
          value={formatInteger(totalRequests)}
          icon={Activity}
          context="Aggregate throughput"
        />
        <MetricCard
          label="Mean uptime"
          value={formatPercent(meanUptime, { precision: 2 })}
          icon={Gauge}
          intent={meanUptime >= 99.9 ? 'healthy' : 'warning'}
          context="Trailing 30 days"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {data.services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Realtime channel</CardTitle>
            <p className="text-xs text-muted-foreground">
              The WebSocket carrying live measurements, alerts and pipeline progress.
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">Connection</span>
              <Badge
                variant={
                  realtimeState === 'open' ? 'healthy' : realtimeState === 'simulated' ? 'info' : 'warning'
                }
                size="sm"
              >
                {realtimeState === 'simulated' ? 'Simulated events' : realtimeState}
              </Badge>
            </div>
            <p className="text-2xs leading-relaxed text-muted-foreground">
              {realtimeState === 'simulated'
                ? 'No WebSocket URL is configured, so the channel is emitting synthetic events. Set VITE_WS_URL to connect the live stream — no application code changes.'
                : 'Events invalidate the affected query caches rather than writing to them directly, so a dropped connection degrades to polling instead of serving stale data.'}
            </p>
          </CardContent>
        </Card>

        <AuditTrail
          entries={audit.data?.items}
          isLoading={audit.isLoading}
          title="Recent platform activity"
          description="Configuration, promotion and access events across the platform."
        />
      </div>
    </div>
  );
}

function ServiceCard({ service }: { service: ServiceHealth }) {
  const latencySpike = service.latencyMs > 250;

  return (
    <Card
      className={cn(
        "relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:content-['']",
        service.status === 'operational' && 'before:bg-healthy',
        service.status === 'warning' && 'before:bg-warning',
        service.status === 'critical' && 'before:bg-critical',
        service.status === 'offline' && 'before:bg-muted-foreground',
      )}
    >
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pl-4">
        <div className="min-w-0">
          <CardTitle className="truncate">{service.name}</CardTitle>
          <p className="mt-0.5 line-clamp-2 text-2xs leading-relaxed text-muted-foreground">
            {service.description}
          </p>
        </div>
        <StatusBadge kind="service" value={service.status} />
      </CardHeader>

      <CardContent className="space-y-3 pl-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="label-meta">p95 latency</p>
            <p
              className={cn(
                'mt-0.5 text-xl font-semibold leading-none tabular-nums',
                latencySpike && 'text-warning',
              )}
            >
              {formatLatency(service.latencyMs)}
            </p>
          </div>
          <Sparkline
            data={service.latencyHistory}
            width={96}
            height={26}
            color={latencySpike ? 'hsl(var(--warning))' : 'hsl(var(--healthy))'}
            filled
            ariaLabel={`${service.name} latency over the last 24 samples`}
          />
        </div>

        <div className="space-y-2">
          <ResourceBar icon={Cpu} label="CPU" percent={service.cpuPercent} />
          <ResourceBar icon={MemoryStick} label="Memory" percent={service.memoryPercent} />
        </div>

        <dl className="grid grid-cols-3 gap-x-3 border-t border-border pt-2.5">
          <div className="min-w-0">
            <dt className="label-meta">Req/min</dt>
            <dd className="truncate text-xs font-semibold tabular-nums">
              {formatInteger(service.requestsPerMinute)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="label-meta">Errors</dt>
            <dd
              className={cn(
                'truncate text-xs font-semibold tabular-nums',
                service.errorRate > 0.01 && 'text-critical',
              )}
            >
              {formatPercent(service.errorRate, { fraction: true, precision: 2 })}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="label-meta">Uptime</dt>
            <dd className="truncate text-xs font-semibold tabular-nums">
              {service.uptimePercent.toFixed(2)}%
            </dd>
          </div>
        </dl>

        <p className="text-2xs text-muted-foreground">
          v{service.version} · checked {formatDateTime(service.lastCheckedAt)}
        </p>
      </CardContent>
    </Card>
  );
}

function ResourceBar({
  icon: Icon,
  label,
  percent,
}: {
  icon: typeof Cpu;
  label: string;
  percent: number;
}) {
  const intent = percent >= 85 ? 'critical' : percent >= 70 ? 'warning' : 'primary';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-2xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Icon className="size-3" aria-hidden="true" />
          {label}
        </span>
        <span
          className={cn(
            'font-semibold tabular-nums',
            intent === 'critical' && 'text-critical',
            intent === 'warning' && 'text-warning',
          )}
        >
          {percent}%
        </span>
      </div>
      <Progress value={percent} size="xs" intent={intent} label={`${label} usage`} />
    </div>
  );
}
