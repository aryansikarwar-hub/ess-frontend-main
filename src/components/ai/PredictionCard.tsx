import { Link } from 'react-router-dom';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Prediction } from '@/types/prediction';
import { RISK_TOKENS } from '@/utils/riskUtils';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ConfidenceIndicator } from './ConfidenceIndicator';
import { ModelBadge } from './ModelBadge';
import { PredictionTimeline } from './PredictionTimeline';

export interface PredictionCardProps {
  prediction: Prediction;
  className?: string;
}

/**
 * One component's forecast, summarised.
 *
 * The horizon strip is the centre of gravity — seeing 87 → 84 → 80 → 71 → 62
 * communicates a trajectory in a way a single "at risk" label never does.
 */
export function PredictionCard({ prediction, className }: PredictionCardProps) {
  const tokens = RISK_TOKENS[prediction.riskLevel];
  const finalHorizon = prediction.horizons[prediction.horizons.length - 1];
  const drop = finalHorizon ? prediction.currentHealth - finalHorizon.healthScore : 0;

  return (
    <Card className={cn('flex flex-col overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border p-3.5">
        <div className="min-w-0 space-y-1">
          <Link
            to={`/components/${prediction.componentId}`}
            className="block truncate font-mono text-sm font-semibold hover:text-primary hover:underline"
          >
            {prediction.componentId}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            {prediction.componentType} · {prediction.lotNumber}
          </p>
        </div>
        <RiskBadge level={prediction.riskLevel} score={Math.round(100 - prediction.currentHealth)} />
      </div>

      <div className="flex-1 space-y-3.5 p-3.5">
        <PredictionTimeline
          currentHealth={prediction.currentHealth}
          horizons={prediction.horizons}
        />

        {drop > 4 ? (
          <p className={cn('flex items-start gap-1.5 text-xs leading-relaxed', tokens.text)}>
            <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Projected to lose <span className="font-semibold tabular-nums">{drop.toFixed(0)} points</span> of
              health over 168 hours
              {prediction.potentialFailureMode ? (
                <>
                  {' '}
                  through <span className="font-medium">{prediction.potentialFailureMode.toLowerCase()}</span>
                </>
              ) : null}
              .
            </span>
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Health is projected to stay within its normal band across the full 168-hour horizon.
          </p>
        )}

        <ConfidenceIndicator value={prediction.overallConfidence} />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-sunken px-3.5 py-2">
        <ModelBadge model={prediction.model} size="sm" compact />
        <Button size="xs" variant="ghost" asChild>
          <Link to={`/components/${prediction.componentId}`}>
            Details
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </Card>
  );
}
