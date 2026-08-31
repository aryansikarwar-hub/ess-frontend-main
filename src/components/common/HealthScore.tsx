import { cn } from '@/lib/utils';
import { healthColor } from '@/utils/riskUtils';

export interface HealthScoreProps {
  /** 0–100. */
  value: number;
  size?: 'sm' | 'default' | 'lg';
  label?: string;
  /** Render as a bar instead of a ring — better inside dense table cells. */
  variant?: 'ring' | 'bar' | 'inline';
  className?: string;
}

/**
 * Health score readout.
 *
 * The colour ramp is a redundant cue: the number itself is always shown, so a
 * reader who cannot distinguish the ring's colour loses nothing.
 */
export function HealthScore({ value, size = 'default', label, variant = 'ring', className }: HealthScoreProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const colour = healthColor(clamped);

  if (variant === 'inline') {
    return (
      <span className={cn('inline-flex items-center gap-1.5 tabular-nums', className)}>
        <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} aria-hidden="true" />
        <span className="font-medium">{clamped.toFixed(0)}%</span>
      </span>
    );
  }

  if (variant === 'bar') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <div className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${clamped}%`, backgroundColor: colour }}
          />
        </div>
        <span className="w-9 shrink-0 text-xs font-semibold tabular-nums">{clamped.toFixed(0)}%</span>
        <span className="sr-only">{label ?? 'Health score'}</span>
      </div>
    );
  }

  const dimension = size === 'sm' ? 36 : size === 'lg' ? 88 : 56;
  const stroke = size === 'sm' ? 3.5 : size === 'lg' ? 7 : 5;
  const radius = (dimension - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div
      className={cn('inline-flex flex-col items-center gap-1', className)}
      role="img"
      aria-label={`${label ?? 'Health score'}: ${clamped.toFixed(0)} out of 100`}
    >
      <div className="relative" style={{ width: dimension, height: dimension }}>
        <svg width={dimension} height={dimension} className="-rotate-90" aria-hidden="true">
          <circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={stroke}
          />
          <circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            fill="none"
            stroke={colour}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center font-semibold tabular-nums',
            size === 'sm' && 'text-2xs',
            size === 'default' && 'text-sm',
            size === 'lg' && 'text-xl',
          )}
        >
          {clamped.toFixed(0)}
        </span>
      </div>
      {label ? <span className="label-meta">{label}</span> : null}
    </div>
  );
}
