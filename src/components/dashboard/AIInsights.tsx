import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AiRecommendation } from '@/types/prediction';
import { AIRecommendation } from '@/components/ai/AIRecommendation';
import { AiPanelMarker } from '@/components/ai/ModelBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { CardSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { useAcknowledgeRecommendation } from '@/hooks/usePredictions';

export interface AIInsightsProps {
  insights: AiRecommendation[] | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  limit?: number;
  className?: string;
}

/**
 * Actionable AI insights.
 *
 * Ordered by priority, capped at three. A feed of twenty model findings is a
 * backlog nobody works; three that an engineer can actually action before lunch
 * is a tool. Everything else remains reachable from Predictions.
 */
export function AIInsights({ insights, isLoading, error, onRetry, limit = 3, className }: AIInsightsProps) {
  const acknowledge = useAcknowledgeRecommendation();
  const rows = (insights ?? []).slice(0, limit);

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>AI Actionable Insights</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Findings that warrant an engineering decision now
          </p>
        </div>
        <AiPanelMarker />
      </CardHeader>

      <CardContent className="flex-1">
        {isLoading ? (
          <CardSkeleton lines={5} />
        ) : error ? (
          <ErrorState error={error} onRetry={onRetry} size="sm" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No open findings"
            description="Every model recommendation in this period has been acknowledged. New findings appear here as soon as they are generated."
            size="sm"
          />
        ) : (
          <div className="space-y-2.5">
            {rows.map((insight) => (
              <AIRecommendation
                key={insight.id}
                recommendation={insight}
                onAcknowledge={(id) => acknowledge.mutate(id)}
                isAcknowledging={acknowledge.isPending && acknowledge.variables === insight.id}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
