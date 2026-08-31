import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Explainability } from '@/types/prediction';
import { RISK_TOKENS, riskLevelFromScore } from '@/utils/riskUtils';
import { ConfidenceIndicator } from './ConfidenceIndicator';
import { FeatureImportance } from './FeatureImportance';
import { ModelBadge } from './ModelBadge';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';

export interface ExplainabilityPanelProps {
  data: Explainability | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Render without the card chrome, for use inside an existing panel. */
  bare?: boolean;
  className?: string;
}

/**
 * "Why is this component high risk?"
 *
 * The reusable explainability surface, used on Component Details, the Risk
 * Alerts drawer and the Predictions page. It answers three questions in the
 * order an engineer asks them: what is the score, what is driving it, and how
 * much should I trust the answer.
 */
export function ExplainabilityPanel({
  data,
  isLoading,
  error,
  onRetry,
  bare = false,
  className,
}: ExplainabilityPanelProps) {
  if (isLoading) return <CardSkeleton lines={6} className={className} />;
  if (error) {
    return (
      <Card className={className}>
        <ErrorState error={error} onRetry={onRetry} size="sm" />
      </Card>
    );
  }
  if (!data) return null;

  const level = riskLevelFromScore(data.score);
  const tokens = RISK_TOKENS[level];

  const body = (
    <>
      {/* Score */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label-meta">{data.scoreLabel}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={cn('text-3xl font-semibold leading-none tabular-nums', tokens.text)}>
              {Math.round(data.score)}
            </span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
        </div>
        <div className="w-36 shrink-0">
          <ConfidenceIndicator value={data.modelConfidence} />
        </div>
      </div>

      <Separator />

      {/* Contributions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold">Top contributing factors</h4>
          <span className="text-2xs text-muted-foreground">SHAP attribution</span>
        </div>
        <FeatureImportance factors={data.factors} />
      </div>

      {/* Narrative */}
      <div className="flex gap-2 rounded-md border border-ai-border bg-ai-soft/60 p-2.5">
        <Info className="mt-px size-3.5 shrink-0 text-ai" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-foreground/90">{data.narrative}</p>
      </div>
    </>
  );

  if (bare) return <div className={cn('space-y-4', className)}>{body}</div>;

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>{data.question}</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Explanation generated from the model's own feature attributions.
          </p>
        </div>
        <ModelBadge model={data.model} />
      </CardHeader>
      <CardContent className="space-y-4">{body}</CardContent>
    </Card>
  );
}
