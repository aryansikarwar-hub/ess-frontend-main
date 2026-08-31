import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ClipboardList, Clock, ExternalLink, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { AiRecommendation as Recommendation, RecommendationPriority } from '@/types/prediction';
import { formatRelative } from '@/utils/dateUtils';
import { ConfidenceIndicator } from './ConfidenceIndicator';

const PRIORITY_META: Record<
  RecommendationPriority,
  { label: string; badge: 'critical-solid' | 'critical' | 'warning' | 'muted'; window: string }
> = {
  immediate: { label: 'Immediate', badge: 'critical-solid', window: 'Act now' },
  high: { label: 'High', badge: 'critical', window: 'Within 48 h' },
  medium: { label: 'Medium', badge: 'warning', window: 'This week' },
  low: { label: 'Low', badge: 'muted', window: 'When convenient' },
};

export interface AIRecommendationProps {
  recommendation: Recommendation;
  onAcknowledge?: (id: string) => void;
  isAcknowledging?: boolean;
  /** Extra action buttons — "Create Report", "Open investigation". */
  actions?: React.ReactNode;
  defaultExpanded?: boolean;
  className?: string;
}

/**
 * A model recommendation, presented for a human decision.
 *
 * The platform never executes one of these. Acknowledging records that a
 * qualified engineer read it — nothing in the physical world changes until a
 * person acts. That constraint is a regulatory requirement in aerospace QA, and
 * the UI is built so it cannot be sidestepped by a mis-click: every action
 * either navigates or annotates.
 */
export function AIRecommendation({
  recommendation,
  onAcknowledge,
  isAcknowledging,
  actions,
  defaultExpanded = false,
  className,
}: AIRecommendationProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const meta = PRIORITY_META[recommendation.priority];
  const acknowledged = Boolean(recommendation.acknowledgedAt);
  const detailId = `${recommendation.id}-detail`;

  return (
    <article
      className={cn(
        'rounded-md border border-ai-border bg-card',
        // A hairline violet rail, so a stack of these is identifiable as model
        // output without tinting the whole card.
        "relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-ai before:content-['']",
        className,
      )}
    >
      <div className="space-y-2.5 p-3.5 pl-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="ai" size="sm">
            <Sparkles aria-hidden="true" />
            AI Insight
          </Badge>
          <Badge variant={meta.badge} size="sm">
            {meta.label}
          </Badge>
          <span className="flex items-center gap-1 text-2xs text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" />
            {meta.window}
          </span>
          <span className="ml-auto text-2xs text-muted-foreground">
            {formatRelative(recommendation.generatedAt)}
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold leading-snug">{recommendation.finding}</h3>
          <div className="flex items-start gap-1.5 rounded-md bg-surface-sunken p-2">
            <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-ai" aria-hidden="true" />
            <p className="text-xs leading-relaxed">
              <span className="font-semibold">Recommended action.</span> {recommendation.recommendedAction}
            </p>
          </div>
        </div>

        <ConfidenceIndicator value={recommendation.confidence} variant="segments" />

        {/* Evidence */}
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-controls={detailId}
          className="flex w-full items-center justify-between gap-2 rounded text-2xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          Supporting evidence · {recommendation.supportingEvidence.length} items
          <ChevronDown
            className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
            aria-hidden="true"
          />
        </button>

        {expanded ? (
          <div id={detailId} className="space-y-2.5 pt-0.5">
            <p className="text-xs leading-relaxed text-muted-foreground">{recommendation.rationale}</p>
            <Separator />
            <dl className="space-y-1.5">
              {recommendation.supportingEvidence.map((evidence) => (
                <div key={evidence.label} className="flex items-baseline justify-between gap-3">
                  <dt className="min-w-0">
                    {evidence.href ? (
                      <Link
                        to={evidence.href}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        {evidence.label}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-xs font-medium">{evidence.label}</span>
                    )}
                    <p className="text-2xs text-muted-foreground">{evidence.detail}</p>
                  </dt>
                  {evidence.value ? (
                    <dd className="shrink-0 text-xs font-semibold tabular-nums">{evidence.value}</dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface-sunken px-3.5 py-2 pl-4">
        {recommendation.targetType === 'component' ? (
          <Button size="xs" variant="outline" asChild>
            <Link to={`/components/${recommendation.targetId}`}>
              View component
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button size="xs" variant="outline" asChild>
            <Link to={`/lots/${recommendation.targetId}`}>
              View lot
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        )}

        {onAcknowledge ? (
          acknowledged ? (
            <span className="inline-flex items-center gap-1 text-2xs font-medium text-healthy">
              <Check className="size-3.5" aria-hidden="true" />
              Acknowledged by {recommendation.acknowledgedBy}
            </span>
          ) : (
            <Button
              size="xs"
              variant="ghost"
              loading={isAcknowledging}
              onClick={() => onAcknowledge(recommendation.id)}
            >
              <Check aria-hidden="true" />
              Acknowledge
            </Button>
          )
        ) : null}

        {actions ?? (
          <Button size="xs" variant="ghost" asChild className="ml-auto">
            <Link to={`/reports?prefill=${recommendation.targetId}`}>
              <ClipboardList aria-hidden="true" />
              Create report
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
