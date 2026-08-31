import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';

export interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  /** Unit suffix, set smaller and lighter beside the figure — "%", "h", "kPa". */
  unit?: string;
  /** Small qualifier under the value — "4 in screening", "168 h horizon". */
  context?: string;
  /** Rendered to the right of the value; typically a DeltaBadge. */
  trailing?: React.ReactNode;
  icon?: LucideIcon;
  intent?: 'neutral' | 'healthy' | 'warning' | 'critical' | 'ai';
  /** Explains how the number is calculated. Shown in a tooltip on the label. */
  help?: string;
  /** Full-bleed content at the bottom — a sparkline, a mini bar. */
  footer?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/**
 * Intent is carried by the figure and its status dot — not by a coloured rail
 * down the side of the card.
 *
 * The rail was doing two things badly: it read as decoration rather than data
 * (nothing about a 3px stripe says *what* is wrong), and a row of tiles each
 * wearing a different coloured edge is the house style of every generic
 * template. Colouring the number itself puts the signal where the eye already
 * is, and pairs it with a dot and a written status so the encoding never
 * depends on colour alone.
 */
const INTENT_VALUE: Record<NonNullable<MetricCardProps['intent']>, string> = {
  neutral: 'text-foreground',
  healthy: 'text-foreground',
  warning: 'text-warning',
  critical: 'text-critical',
  ai: 'text-ai',
};

const INTENT_ICON: Record<NonNullable<MetricCardProps['intent']>, string> = {
  neutral: 'text-muted-foreground/60',
  healthy: 'text-healthy',
  warning: 'text-warning',
  critical: 'text-critical',
  ai: 'text-ai',
};

const INTENT_DOT: Record<NonNullable<MetricCardProps['intent']>, string | null> = {
  neutral: null,
  healthy: 'bg-healthy',
  warning: 'bg-warning',
  critical: 'bg-critical',
  ai: 'bg-ai',
};

/** Compact metric tile. */
export function MetricCard({
  label,
  value,
  unit,
  context,
  trailing,
  icon: Icon,
  intent = 'neutral',
  help,
  footer,
  className,
  onClick,
}: MetricCardProps) {
  const interactive = Boolean(onClick);
  const dot = INTENT_DOT[intent];

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {dot ? (
            <span
              className={cn('size-1.5 shrink-0 rounded-full', dot)}
              aria-hidden="true"
            />
          ) : null}
          <span className="label-meta truncate">{label}</span>
          {help ? (
            <Tooltip content={help}>
              <span className="shrink-0 text-muted-foreground/60 transition-colors hover:text-muted-foreground">
                <HelpCircle className="size-3" />
                <span className="sr-only">About this metric</span>
              </span>
            </Tooltip>
          ) : null}
        </div>
        {Icon ? <Icon className={cn('size-3.5 shrink-0', INTENT_ICON[intent])} aria-hidden="true" /> : null}
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-1">
          <span
            className={cn(
              'readout text-metric font-semibold leading-none',
              INTENT_VALUE[intent],
            )}
          >
            {value}
          </span>
          {unit ? (
            <span className="text-xs font-medium text-muted-foreground">{unit}</span>
          ) : null}
        </div>
        {trailing}
      </div>

      {context ? (
        <p className="mt-1.5 truncate text-xs leading-snug text-muted-foreground">{context}</p>
      ) : null}
      {footer ? <div className="mt-2.5">{footer}</div> : null}
    </>
  );

  const classes = cn('relative p-3', className);

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'rounded-md border border-border bg-card text-left text-card-foreground',
          'transition-colors hover:border-border-strong hover:bg-accent/40',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'focus-visible:ring-offset-background',
          classes,
        )}
      >
        {content}
      </button>
    );
  }

  return <Card className={classes}>{content}</Card>;
}
