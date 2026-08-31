import {
  Activity,
  Cpu,
  Database,
  Gauge,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Kpi, KpiId } from '@/types/dashboard';
import { MetricCard } from '@/components/common/MetricCard';
import { DeltaBadge } from '@/components/common/RiskBadge';
import { Sparkline } from '@/components/charts/Sparkline';
import { formatInteger, formatPercent } from '@/utils/formatting';

const KPI_ICONS: Record<KpiId, LucideIcon> = {
  'total-lots': Database,
  'active-components': Cpu,
  'high-risk-components': ShieldAlert,
  'anomalies-detected': Activity,
  'prediction-accuracy': Target,
  'system-health': Gauge,
};

const KPI_HELP: Record<KpiId, string> = {
  'total-lots': 'Lots registered in the platform, including those still in screening.',
  'active-components':
    'Components with at least one measurement in the retention window and a status other than critical.',
  'high-risk-components': 'Components whose risk score falls in the high or critical band (65 and above).',
  'anomalies-detected':
    'Detections across all three models in the selected period, before false-positive review.',
  'prediction-accuracy':
    'Agreement between the 168-hour degradation forecast and the observed outcome on the holdout set.',
  'system-health': 'Composite of service uptime, penalised for any service not in an operational state.',
};

const SPARK_COLORS: Record<Kpi['intent'], string> = {
  neutral: 'hsl(var(--primary))',
  healthy: 'hsl(var(--healthy))',
  warning: 'hsl(var(--warning))',
  critical: 'hsl(var(--critical))',
};

function formatValue(kpi: Kpi): string {
  switch (kpi.format) {
    case 'percent':
      return formatPercent(kpi.value, { precision: 1 });
    case 'score':
      return kpi.value.toFixed(1);
    default:
      return formatInteger(kpi.value);
  }
}

export interface KPICardProps {
  kpi: Kpi;
  onClick?: () => void;
}

/**
 * Dashboard KPI tile.
 *
 * Four facts, in a fixed reading order: the value, its direction of travel, the
 * context that makes it interpretable, and the fourteen-period shape. A number
 * with no trend and no baseline is decoration — this platform's users are
 * making hold-or-release decisions on these tiles.
 */
export function KPICard({ kpi, onClick }: KPICardProps) {
  return (
    <MetricCard
      label={kpi.label}
      value={formatValue(kpi)}
      icon={KPI_ICONS[kpi.id]}
      intent={kpi.intent}
      help={KPI_HELP[kpi.id]}
      context={kpi.context}
      onClick={onClick}
      trailing={
        <DeltaBadge value={kpi.trend.changePercent} higherIsBetter={kpi.trend.higherIsBetter} />
      }
      footer={
        <div className="flex items-end justify-between gap-2">
          <span className="text-2xs text-muted-foreground">{kpi.trend.periodLabel}</span>
          <Sparkline
            data={kpi.trend.sparkline}
            width={84}
            height={22}
            color={SPARK_COLORS[kpi.intent]}
            ariaLabel={`${kpi.label} over the last 14 periods`}
          />
        </div>
      }
    />
  );
}
