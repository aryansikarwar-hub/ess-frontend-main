import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  /** Say what would put content here, not merely that there is none. */
  description?: string;
  action?: { label: string; onClick: () => void; icon?: LucideIcon };
  secondaryAction?: { label: string; onClick: () => void };
  size?: 'sm' | 'default';
  className?: string;
}

/**
 * Empty state.
 *
 * "No results" on its own leaves the user stuck. Every empty state in the
 * platform names the reason and offers the next step — clear the filters,
 * upload data, widen the date range.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  size = 'default',
  className,
}: EmptyStateProps) {
  const ActionIcon = action?.icon;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        size === 'sm' ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-14',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-full border border-border bg-surface-sunken text-muted-foreground',
          size === 'sm' ? 'size-9' : 'size-12',
        )}
        aria-hidden="true"
      >
        <Icon className={size === 'sm' ? 'size-4' : 'size-5'} />
      </div>

      <div className="max-w-sm space-y-1">
        <p className={cn('font-semibold', size === 'sm' ? 'text-sm' : 'text-base')}>{title}</p>
        {description ? <p className="text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>

      {action || secondaryAction ? (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action ? (
            <Button size="sm" onClick={action.onClick}>
              {ActionIcon ? <ActionIcon aria-hidden="true" /> : null}
              {action.label}
            </Button>
          ) : null}
          {secondaryAction ? (
            <Button size="sm" variant="ghost" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
