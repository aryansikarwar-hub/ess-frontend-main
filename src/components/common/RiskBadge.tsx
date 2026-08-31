import { AlertOctagon, AlertTriangle, ArrowDown, ArrowUp, Minus, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { RiskLevel } from '@/types/common';
import { cn } from '@/lib/utils';
import { RISK_LEVEL_LABELS, RISK_TOKENS, riskLevelFromScore } from '@/utils/riskUtils';

const RISK_ICONS: Record<RiskLevel, LucideIcon> = {
  low: ShieldCheck,
  medium: AlertTriangle,
  high: ShieldAlert,
  critical: AlertOctagon,
};

export interface RiskBadgeProps {
  /** Either pass an explicit level, or a score and let it be derived. */
  level?: RiskLevel;
  score?: number;
  /** Append the numeric score to the label: "High · 79". */
  showScore?: boolean;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

export function RiskBadge({ level, score, showScore = false, size = 'default', className }: RiskBadgeProps) {
  const resolved: RiskLevel = level ?? riskLevelFromScore(score ?? 0);
  const Icon = RISK_ICONS[resolved];
  const tokens = RISK_TOKENS[resolved];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border font-semibold leading-none',
        tokens.soft,
        size === 'sm' && 'h-[1.125rem] px-1 text-2xs',
        size === 'default' && 'h-5 px-1.5 text-2xs',
        size === 'lg' && 'h-6 gap-1.5 px-2 text-xs',
        className,
      )}
    >
      <Icon className={cn('shrink-0', size === 'lg' ? 'size-3.5' : 'size-3')} aria-hidden="true" />
      {RISK_LEVEL_LABELS[resolved]}
      {showScore && score !== undefined ? (
        <>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="tabular-nums">{Math.round(score)}</span>
          <span className="sr-only"> risk score out of 100</span>
        </>
      ) : null}
    </span>
  );
}

/**
 * Signed delta chip. `higherIsBetter` decides the colour — a rising risk score
 * is red, a rising health score is green, and the arrow direction is the same
 * in both cases so it always reads as "which way is this moving".
 */
export function DeltaBadge({
  value,
  higherIsBetter = true,
  suffix = '%',
  className,
}: {
  value: number;
  higherIsBetter?: boolean;
  suffix?: string;
  className?: string;
}) {
  const flat = Math.abs(value) < 0.05;
  const good = flat ? null : value > 0 === higherIsBetter;
  const Icon = flat ? Minus : value > 0 ? ArrowUp : ArrowDown;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums',
        good === null && 'text-muted-foreground',
        good === true && 'text-healthy',
        good === false && 'text-critical',
        className,
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {flat ? '0' : Math.abs(value).toFixed(1)}
      {suffix}
      <span className="sr-only">
        {flat ? 'unchanged' : value > 0 ? 'increase' : 'decrease'}
        {good === false ? ', unfavourable' : good === true ? ', favourable' : ''}
      </span>
    </span>
  );
}
