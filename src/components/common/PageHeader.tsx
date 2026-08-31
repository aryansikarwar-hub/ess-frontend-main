import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Chips rendered beside the title — status, lot number, model badge. */
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  /** Rendered below the header — a filter bar, a tab strip. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The header every page starts with.
 *
 * The `h1` lives here and nowhere else, so each route contributes exactly one
 * top-level heading to the document outline.
 */
export function PageHeader({ title, subtitle, meta, actions, children, className }: PageHeaderProps) {
  return (
    <header className={cn('space-y-2.5', className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* One step down from the old size. A page title is a label, not a
                billboard — at 22px it was consuming a band of screen that the
                data below it needed. */}
            <h1 className="truncate text-xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {meta}
          </div>
          {subtitle ? (
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>

        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  );
}

/** Label/value pair used in detail headers and summary strips. */
export function MetaItem({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="label-meta">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

/** Horizontal strip of MetaItems, wrapping on narrow viewports. */
export function MetaStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        'grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-start lg:gap-x-7',
        className,
      )}
    >
      {children}
    </dl>
  );
}
