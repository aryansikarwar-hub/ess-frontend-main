import * as React from 'react';
import { ArrowRight, History } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AuditEntry } from '@/types/audit';
import { AUDIT_ACTION_LABELS } from '@/types/audit';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/SkeletonLoader';
import { formatDateTime, formatRelative } from '@/utils/dateUtils';
import { initials } from '@/utils/formatting';

export interface AuditTrailProps {
  entries: AuditEntry[] | undefined;
  isLoading?: boolean;
  title?: string;
  description?: string;
  limit?: number;
  bare?: boolean;
  className?: string;
}

/**
 * Immutable activity record.
 *
 * The before/after diff is the whole point — "risk threshold changed" is not an
 * audit trail, "criticalAlertScore 90 → 85 by Anita Raghavan at 14:22 from
 * 10.42.6.19" is. Reused for platform-wide audit and per-resource history.
 */
export function AuditTrail({
  entries,
  isLoading,
  title = 'Audit Trail',
  description = 'Every configuration, approval and access event, retained for compliance review.',
  limit,
  bare,
  className,
}: AuditTrailProps) {
  const rows = limit ? (entries ?? []).slice(0, limit) : (entries ?? []);

  const body = isLoading ? (
    <ListSkeleton rows={5} />
  ) : rows.length === 0 ? (
    <EmptyState
      icon={History}
      title="No recorded activity"
      description="Configuration changes, approvals and access events appear here as they happen."
      size="sm"
    />
  ) : (
    <ol className="divide-y divide-border">
      {rows.map((entry) => (
        <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-start gap-2.5">
            <span
              className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[0.625rem] font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              {initials(entry.actor)}
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
                <span className="font-medium">{entry.actor}</span>
                <span className="text-muted-foreground">{AUDIT_ACTION_LABELS[entry.action].toLowerCase()}</span>
                <span className="font-mono text-2xs text-foreground">{entry.resourceId}</span>
              </div>

              <FieldDiff before={entry.before} after={entry.after} />

              {entry.note ? (
                <p className="text-2xs italic leading-relaxed text-muted-foreground">{entry.note}</p>
              ) : null}

              <p className="flex flex-wrap items-center gap-x-2 text-2xs text-muted-foreground">
                <Badge variant="muted" size="sm">
                  {entry.actorRole}
                </Badge>
                <time dateTime={entry.timestamp} title={formatDateTime(entry.timestamp)}>
                  {formatRelative(entry.timestamp)}
                </time>
                <span className="font-mono">{entry.ipAddress}</span>
                <span>{entry.resourceType}</span>
              </p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );

  if (bare) return <div className={className}>{body}</div>;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}

/**
 * Field-level diff.
 *
 * Only fields that actually changed are shown; echoing unchanged values is how
 * a diff becomes noise nobody reads.
 */
function FieldDiff({
  before,
  after,
}: {
  before: Record<string, string> | null;
  after: Record<string, string> | null;
}) {
  const keys = React.useMemo(() => {
    const all = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
    return Array.from(all).filter((key) => (before?.[key] ?? null) !== (after?.[key] ?? null));
  }, [before, after]);

  if (keys.length === 0) return null;

  return (
    <dl className="space-y-0.5 rounded-md border border-border bg-surface-sunken px-2 py-1.5">
      {keys.map((key) => (
        <div key={key} className="flex flex-wrap items-baseline gap-x-1.5 text-2xs">
          <dt className="font-mono text-muted-foreground">{key}</dt>
          <dd className="flex items-center gap-1.5">
            {before?.[key] !== undefined ? (
              <span className={cn('font-mono line-through', 'text-critical/80')}>{before[key]}</span>
            ) : (
              <span className="italic text-muted-foreground">unset</span>
            )}
            <ArrowRight className="size-2.5 text-muted-foreground" aria-hidden="true" />
            {after?.[key] !== undefined ? (
              <span className="font-mono font-semibold text-healthy">{after[key]}</span>
            ) : (
              <span className="italic text-muted-foreground">removed</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
