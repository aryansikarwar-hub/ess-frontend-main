import type { Alert, AlertSource, AlertStatus } from '@/types/alert';
import type { Severity } from '@/types/common';
import { hoursAgo, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { criticalComponents, featuredComponents } from './mockComponents';
import { assignableEngineers } from './mockUsers';

const random = rng(447722);

interface AlertTemplate {
  title: (componentId: string) => string;
  description: string;
  prediction: string;
  source: AlertSource;
}

const TEMPLATES: AlertTemplate[] = [
  {
    title: (id) => `Thermal interface degradation predicted — ${id}`,
    description:
      'Junction temperature has risen 4.8 °C over 24 hours at a fixed chamber set point while thermal stress accumulation crossed the fatigue budget for the cycle count.',
    prediction: 'Health falls below the 40% failure threshold within 48 hours if screening continues unchanged.',
    source: 'prediction-model',
  },
  {
    title: (id) => `Seal integrity breach — ${id}`,
    description:
      'Sealed cavity pressure is decaying at 2.1 kPa per cycle against a 0.4 kPa limit, with enclosure humidity rising in step.',
    prediction: 'Containment failure expected inside the next 24 hours of screening.',
    source: 'anomaly-detector',
  },
  {
    title: (id) => `Resonant amplitude exceeded — ${id}`,
    description:
      'Vibration RMS has climbed 1.32 g across five cycles with the peak migrating toward the 640 Hz structural mode.',
    prediction: 'Bond wire fatigue probability reaches 61% before the profile completes.',
    source: 'risk-engine',
  },
  {
    title: (id) => `Regulation envelope excursion — ${id}`,
    description:
      'Output ripple widened to ±0.086 V, roughly triple the pre-screen baseline, correlating with chamber ramp rate rather than load.',
    prediction: 'Capacitor ESR drift projected to breach specification within 96 hours.',
    source: 'threshold',
  },
];

let sequence = 700;

function buildAlert(componentId: string, index: number): Alert {
  const component = [...featuredComponents, ...criticalComponents].find(
    (entry) => entry.componentId === componentId,
  );
  const template = TEMPLATES[index % TEMPLATES.length] as AlertTemplate;
  const riskScore = component?.riskScore ?? random.int(62, 96);
  const severity: Severity = riskScore >= 85 ? 'critical' : riskScore >= 70 ? 'warning' : 'info';

  const ageHours = random.int(1, 96);
  const status: AlertStatus =
    ageHours < 6
      ? 'open'
      : ageHours < 30
        ? random.pick(['open', 'acknowledged'] as const)
        : random.pick(['acknowledged', 'assigned', 'resolved'] as const);

  const acknowledged = status !== 'open';
  sequence += 1;

  return {
    id: `alt-${sequence}`,
    alertId: `ALT-2026-${sequence}`,
    title: template.title(componentId),
    description: template.description,
    severity,
    riskLevel: component?.riskLevel ?? 'high',
    riskScore,
    status,
    source: template.source,
    componentId,
    componentType: component?.type ?? 'Thermal Sensor',
    lotId: component?.lotId ?? 'lot-004',
    lotNumber: component?.lotNumber ?? 'LOT-2026-004',
    prediction: template.prediction,
    predictionConfidence: roundTo(clamp((component?.confidence ?? 0.88) + random.float(-0.04, 0.03), 0.6, 0.98), 2),
    createdAt: iso(hoursAgo(ageHours)),
    acknowledgedBy: acknowledged ? random.pick(assignableEngineers).name : null,
    acknowledgedAt: acknowledged ? iso(hoursAgo(Math.max(1, ageHours - random.int(1, 12)))) : null,
    assignedTo: status === 'assigned' || status === 'resolved' ? random.pick(assignableEngineers).name : null,
    resolvedAt: status === 'resolved' ? iso(hoursAgo(Math.max(1, ageHours - random.int(12, 40)))) : null,
    slaHoursRemaining: status === 'resolved' ? null : roundTo(random.float(-6, 40, 1), 1),
  };
}

const alertSources = [
  ...featuredComponents.map((component) => component.componentId),
  ...criticalComponents.slice(0, 34).map((component) => component.componentId),
];

export const mockAlerts: Alert[] = alertSources
  .map((componentId, index) => buildAlert(componentId, index))
  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

export const alertById = new Map<string, Alert>(mockAlerts.map((alert) => [alert.alertId, alert]));

/** Unresolved critical alerts, newest first — the Risk & Alerts hero list. */
export const criticalAlerts: Alert[] = mockAlerts.filter(
  (alert) => alert.severity === 'critical' && alert.status !== 'resolved',
);

export const recentAlerts: Alert[] = mockAlerts.slice(0, 8);
