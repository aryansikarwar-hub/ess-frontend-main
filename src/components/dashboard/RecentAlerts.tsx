import { Link } from 'react-router-dom';
import { ArrowRight, BellOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Alert } from '@/types/alert';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { formatRelative } from '@/utils/dateUtils';

export interface RecentAlertsProps {
  alerts: Alert[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  limit?: number;
  className?: string;
}

/**
 * Compact alert feed for the dashboard.
 *
 * A list, not cards: on the overview the question is "is there anything new
 * and how bad", and eight scannable rows answer it faster than three
 * fully-detailed cards. The full treatment lives on Risk & Alerts.
 */
export function RecentAlerts({ alerts, isLoading, error, onRetry, limit = 6, className }: RecentAlertsProps) {
  const rows = (alerts ?? []).slice(0, limit);
  const unresolved = (alerts ?? []).filter((alert) => alert.status !== 'resolved').length;

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Recent Alerts</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">Newest first across all sources</p>
        </div>
        {unresolved > 0 ? (
          <Badge variant="critical" size="sm">
            {unresolved} open
          </Badge>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 p-0">
        {isLoading ? (
          <div className="px-4">
            <ListSkeleton rows={4} />
          </div>
        ) : error ? (
          <ErrorState error={error} onRetry={onRetry} size="sm" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="No alerts"
            description="Nothing has crossed an alerting threshold in this period."
            size="sm"
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((alert) => (
              <li key={alert.id}>
                <Link
                  to={alert.componentId ? `/components/${alert.componentId}` : '/risk-alerts'}
                  className="flex items-start gap-2.5 px-4 py-2.5 transition-colors hover:bg-accent/60"
                >
                  <span
                    className={cn(
                      'mt-1.5 size-1.5 shrink-0 rounded-full',
                      alert.severity === 'critical'
                        ? 'bg-critical'
                        : alert.severity === 'warning'
                          ? 'bg-warning'
                          : 'bg-info',
                    )}
                    aria-hidden="true"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{alert.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-muted-foreground">
                      {alert.lotNumber ? <span>{alert.lotNumber}</span> : null}
                      <span>{formatRelative(alert.createdAt)}</span>
                      {alert.acknowledgedBy ? <span>· ack {alert.acknowledgedBy}</span> : null}
                    </span>
                  </span>

                  <StatusBadge kind="alert" value={alert.status} size="sm" className="mt-0.5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <div className="border-t border-border px-2 py-1.5">
        <Button size="xs" variant="ghost" asChild className="w-full justify-center">
          <Link to="/risk-alerts">
            View all alerts
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </Card>
  );
}
