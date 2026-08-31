import {
  AlertOctagon,
  AlertTriangle,
  Ban,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Eye,
  Info,
  Loader2,
  MinusCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { HealthStatus, Severity } from '@/types/common';
import type { AlertStatus } from '@/types/alert';
import type { AnomalyStatus } from '@/types/anomaly';
import type { InvestigationStatus } from '@/types/investigation';
import type { ReportStatus } from '@/types/report';
import type { ServiceStatus } from '@/types/system';
import type { TestStatus } from '@/types/lot';
import type { UserStatus } from '@/types/user';
import { cn } from '@/lib/utils';
import { HEALTH_STATUS_LABELS, SEVERITY_LABELS } from '@/utils/riskUtils';

/**
 * The platform's one status chip.
 *
 * Accessibility rule enforced here rather than left to each caller: a status is
 * always icon + text + colour. Colour alone fails for the ~8% of male users
 * with a colour-vision deficiency, and this application is read under
 * fluorescent light on cheap panels in a test lab.
 */
type Tone = 'healthy' | 'warning' | 'critical' | 'info' | 'neutral' | 'ai';

const TONE_CLASSES: Record<Tone, string> = {
  healthy: 'border-healthy/25 bg-healthy-soft text-healthy',
  warning: 'border-warning/25 bg-warning-soft text-warning',
  critical: 'border-critical/25 bg-critical-soft text-critical',
  info: 'border-info/25 bg-info-soft text-info',
  neutral: 'border-border bg-muted text-muted-foreground',
  ai: 'border-ai-border bg-ai-soft text-ai',
};

interface Descriptor {
  label: string;
  tone: Tone;
  icon: LucideIcon;
}

const HEALTH: Record<HealthStatus, Descriptor> = {
  healthy: { label: HEALTH_STATUS_LABELS.healthy, tone: 'healthy', icon: ShieldCheck },
  monitoring: { label: HEALTH_STATUS_LABELS.monitoring, tone: 'info', icon: Eye },
  'at-risk': { label: HEALTH_STATUS_LABELS['at-risk'], tone: 'warning', icon: AlertTriangle },
  critical: { label: HEALTH_STATUS_LABELS.critical, tone: 'critical', icon: AlertOctagon },
};

const SEVERITY: Record<Severity, Descriptor> = {
  critical: { label: SEVERITY_LABELS.critical, tone: 'critical', icon: AlertOctagon },
  warning: { label: SEVERITY_LABELS.warning, tone: 'warning', icon: AlertTriangle },
  info: { label: SEVERITY_LABELS.info, tone: 'info', icon: Info },
};

const TEST: Record<TestStatus, Descriptor> = {
  scheduled: { label: 'Scheduled', tone: 'neutral', icon: Clock },
  'in-progress': { label: 'In Progress', tone: 'info', icon: Loader2 },
  completed: { label: 'Completed', tone: 'healthy', icon: CheckCircle2 },
  aborted: { label: 'Aborted', tone: 'critical', icon: Ban },
};

const ANOMALY: Record<AnomalyStatus, Descriptor> = {
  new: { label: 'New', tone: 'critical', icon: CircleDot },
  investigating: { label: 'Investigating', tone: 'warning', icon: CircleDashed },
  resolved: { label: 'Resolved', tone: 'healthy', icon: CheckCircle2 },
  'false-positive': { label: 'False Positive', tone: 'neutral', icon: MinusCircle },
};

const ALERT: Record<AlertStatus, Descriptor> = {
  open: { label: 'Open', tone: 'critical', icon: CircleDot },
  acknowledged: { label: 'Acknowledged', tone: 'warning', icon: Eye },
  assigned: { label: 'Assigned', tone: 'info', icon: CircleDashed },
  resolved: { label: 'Resolved', tone: 'healthy', icon: CheckCircle2 },
  suppressed: { label: 'Suppressed', tone: 'neutral', icon: MinusCircle },
};

const INVESTIGATION: Record<InvestigationStatus, Descriptor> = {
  open: { label: 'Open', tone: 'critical', icon: CircleDot },
  investigating: { label: 'Investigating', tone: 'warning', icon: CircleDashed },
  'action-required': { label: 'Action Required', tone: 'critical', icon: AlertTriangle },
  resolved: { label: 'Resolved', tone: 'info', icon: CheckCircle2 },
  approved: { label: 'Approved', tone: 'healthy', icon: ShieldCheck },
  closed: { label: 'Closed', tone: 'neutral', icon: MinusCircle },
};

const REPORT: Record<ReportStatus, Descriptor> = {
  queued: { label: 'Queued', tone: 'neutral', icon: Clock },
  generating: { label: 'Generating', tone: 'info', icon: Loader2 },
  ready: { label: 'Ready', tone: 'healthy', icon: CheckCircle2 },
  failed: { label: 'Failed', tone: 'critical', icon: XCircle },
  expired: { label: 'Expired', tone: 'neutral', icon: MinusCircle },
};

const SERVICE: Record<ServiceStatus, Descriptor> = {
  operational: { label: 'Operational', tone: 'healthy', icon: CheckCircle2 },
  warning: { label: 'Warning', tone: 'warning', icon: AlertTriangle },
  critical: { label: 'Critical', tone: 'critical', icon: AlertOctagon },
  offline: { label: 'Offline', tone: 'neutral', icon: Ban },
};

const USER: Record<UserStatus, Descriptor> = {
  active: { label: 'Active', tone: 'healthy', icon: CheckCircle2 },
  invited: { label: 'Invited', tone: 'info', icon: Clock },
  suspended: { label: 'Suspended', tone: 'warning', icon: Ban },
  deactivated: { label: 'Deactivated', tone: 'neutral', icon: MinusCircle },
};

export type StatusKind =
  | 'health'
  | 'severity'
  | 'test'
  | 'anomaly'
  | 'alert'
  | 'investigation'
  | 'report'
  | 'service'
  | 'user';

const REGISTRY: Record<StatusKind, Record<string, Descriptor>> = {
  health: HEALTH,
  severity: SEVERITY,
  test: TEST,
  anomaly: ANOMALY,
  alert: ALERT,
  investigation: INVESTIGATION,
  report: REPORT,
  service: SERVICE,
  user: USER,
};

export interface StatusBadgeProps {
  kind: StatusKind;
  value: string;
  size?: 'sm' | 'default';
  /** Hide the text on very narrow layouts. The accessible name is preserved. */
  iconOnly?: boolean;
  className?: string;
}

export function StatusBadge({ kind, value, size = 'default', iconOnly, className }: StatusBadgeProps) {
  const descriptor = REGISTRY[kind][value] ?? {
    label: value,
    tone: 'neutral' as Tone,
    icon: Info,
  };
  const Icon = descriptor.icon;
  const spinning = descriptor.icon === Loader2;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border font-semibold leading-none',
        TONE_CLASSES[descriptor.tone],
        size === 'sm' ? 'h-[1.125rem] px-1 text-2xs' : 'h-5 px-1.5 text-2xs',
        iconOnly && 'w-5 justify-center px-0',
        className,
      )}
      title={iconOnly ? descriptor.label : undefined}
    >
      <Icon className={cn('size-3 shrink-0', spinning && 'animate-spin')} aria-hidden="true" />
      {iconOnly ? <span className="sr-only">{descriptor.label}</span> : descriptor.label}
    </span>
  );
}

/** Small coloured dot + label, for dense contexts where a chip is too heavy. */
export function StatusDot({ kind, value, className }: Omit<StatusBadgeProps, 'size' | 'iconOnly'>) {
  const descriptor = REGISTRY[kind][value] ?? { label: value, tone: 'neutral' as Tone, icon: Info };
  const dotColour: Record<Tone, string> = {
    healthy: 'bg-healthy',
    warning: 'bg-warning',
    critical: 'bg-critical',
    info: 'bg-info',
    neutral: 'bg-muted-foreground',
    ai: 'bg-ai',
  };

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs', className)}>
      <span className={cn('size-1.5 shrink-0 rounded-full', dotColour[descriptor.tone])} aria-hidden="true" />
      {descriptor.label}
    </span>
  );
}
