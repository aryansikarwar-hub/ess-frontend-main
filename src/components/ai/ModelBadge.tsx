import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import type { ModelReference } from '@/types/prediction';
import { formatRelative } from '@/utils/dateUtils';

export interface ModelBadgeProps {
  model: Pick<ModelReference, 'name' | 'version'> & Partial<Pick<ModelReference, 'algorithm' | 'trainedAt'>>;
  size?: 'sm' | 'default';
  /** Hide the model name and show only the version. */
  compact?: boolean;
  className?: string;
}

/**
 * Provenance chip for anything a model produced.
 *
 * Violet is reserved platform-wide for model output. If it is violet, a model
 * said it — and this badge names which model and which version, so a number on
 * screen can always be traced back to a specific artefact in the registry.
 */
export function ModelBadge({ model, size = 'default', compact = false, className }: ModelBadgeProps) {
  return (
    <Tooltip
      content={
        <div className="space-y-0.5">
          <p className="font-semibold">
            {model.name} {model.version}
          </p>
          {model.algorithm ? <p className="text-muted-foreground">{model.algorithm}</p> : null}
          {model.trainedAt ? (
            <p className="text-muted-foreground">Trained {formatRelative(model.trainedAt)}</p>
          ) : null}
        </div>
      }
    >
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded border border-ai-border bg-ai-soft font-semibold text-ai',
          size === 'sm' ? 'h-[1.125rem] px-1 text-2xs' : 'h-5 px-1.5 text-2xs',
          className,
        )}
      >
        <Sparkles className="size-3 shrink-0" aria-hidden="true" />
        {compact ? model.version : `${model.name} ${model.version}`}
      </span>
    </Tooltip>
  );
}

/** Marks a whole panel as model-generated. Used as a card header adornment. */
export function AiPanelMarker({ label = 'AI generated', className }: { label?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-2xs font-semibold text-ai', className)}>
      <Sparkles className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}
