import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ClipboardList, Clock, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import type { Alert } from '@/types/alert';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator';
import { RISK_TOKENS } from '@/utils/riskUtils';
import { formatRelative } from '@/utils/dateUtils';

export interface AlertCardProps {
  alert: Alert;
  onAcknowledge?: (alertId: string) => void;
  onAssign?: (alertId: string) => void;
  onCreateReport?: (alert: Alert) => void;
  isAcknowledging?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * A single critical alert with its response actions.
 *
 * The SLA countdown is the element operators react to first, so it is placed
 * where the eye lands after the title and turns red the moment it goes
 * negative — an overdue alert should look overdue, not merely be overdue.
 */
export function AlertCard({
  alert,
  onAcknowledge,
  onAssign,
  onCreateReport,
  isAcknowledging,
  compact = false,
  className,
}: AlertCardProps) {
  const tokens = RISK_TOKENS[alert.riskLevel];
  const overdue = alert.slaHoursRemaining !== null && alert.slaHoursRemaining < 0;

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-md border border-border bg-card',
        "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:content-['']",
        alert.severity === 'critical' ? 'before:bg-critical' : alert.severity === 'warning' ? 'before:bg-warning' : 'before:bg-info',
        className,
      )}
    >
      <div className={cn('space-y-2', compact ? 'p-3 pl-3.5' : 'p-3.5 pl-4')}>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge kind="severity" value={alert.severity} size="sm" />
          <RiskBadge level={alert.riskLevel} score={alert.riskScore} showScore size="sm" />
          <StatusBadge kind="alert" value={alert.status} size="sm" />

          {alert.slaHoursRemaining !== null ? (
            <Tooltip content={overdue ? 'The recommended response window has elapsed.' : 'Time remaining in the recommended response window.'}>
              <span
                className={cn(
                  'ml-auto inline-flex items-center gap-1 text-2xs font-semibold tabular-nums',
                  overdue ? 'text-critical' : 'text-muted-foreground',
                )}
              >
                <Clock className="size-3" aria-hidden="true" />
                {overdue
                  ? `${Math.abs(alert.slaHoursRemaining).toFixed(0)}h overdue`
                  : `${alert.slaHoursRemaining.toFixed(0)}h left`}
              </span>
            </Tooltip>
          ) : null}
        </div>

        <div className="space-y-1">
          <h3 className={cn('font-semibold leading-snug', compact ? 'text-xs' : 'text-sm')}>
            {alert.title}
          </h3>
          {!compact ? (
            <p className="text-xs leading-relaxed text-muted-foreground">{alert.description}</p>
          ) : null}
        </div>

        {alert.prediction ? (
          <div className="flex items-start gap-1.5 rounded-md border border-ai-border bg-ai-soft/50 p-2">
            <span className="mt-px shrink-0 text-2xs font-semibold uppercase tracking-wider text-ai">
              Forecast
            </span>
            <p className="text-xs leading-relaxed">{alert.prediction}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-muted-foreground">
          {alert.componentId ? (
            <Link
              to={`/components/${alert.componentId}`}
              className="font-mono font-medium text-primary hover:underline"
            >
              {alert.componentId}
            </Link>
          ) : null}
          {alert.lotNumber ? (
            <Link to={`/lots/${alert.lotId}`} className="hover:text-foreground hover:underline">
              {alert.lotNumber}
            </Link>
          ) : null}
          <span>{formatRelative(alert.createdAt)}</span>
          {alert.assignedTo ? <span>Assigned to {alert.assignedTo}</span> : null}
        </div>

        {alert.predictionConfidence !== null && !compact ? (
          <ConfidenceIndicator value={alert.predictionConfidence} variant="segments" />
        ) : null}
      </div>

      {onAcknowledge || onAssign || onCreateReport ? (
        <div
          className={cn(
            'flex flex-wrap items-center gap-1.5 border-t border-border bg-surface-sunken px-3.5 py-2',
            compact ? 'pl-3.5' : 'pl-4',
          )}
        >
          {alert.componentId ? (
            <Button size="xs" variant="outline" asChild>
              <Link to={`/components/${alert.componentId}`}>
                View
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          {onAcknowledge && alert.status === 'open' ? (
            <Button size="xs" variant="ghost" loading={isAcknowledging} onClick={() => onAcknowledge(alert.alertId)}>
              <Check aria-hidden="true" />
              Acknowledge
            </Button>
          ) : alert.acknowledgedBy ? (
            <Badge variant="muted" size="sm">
              <Check aria-hidden="true" />
              {alert.acknowledgedBy}
            </Badge>
          ) : null}

          {onAssign ? (
            <Button size="xs" variant="ghost" onClick={() => onAssign(alert.alertId)}>
              <UserPlus aria-hidden="true" />
              Assign
            </Button>
          ) : null}

          {onCreateReport ? (
            <Button size="xs" variant="ghost" className="ml-auto" onClick={() => onCreateReport(alert)}>
              <ClipboardList aria-hidden="true" />
              Investigate
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
