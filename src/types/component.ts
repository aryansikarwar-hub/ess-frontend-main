import type { HealthStatus, ISODateString, RiskLevel } from './common';
import type { MeasurementType } from './measurement';

export const COMPONENT_TYPES = [
  'Thermal Sensor',
  'Vibration Sensor',
  'Voltage Regulator',
  'Pressure Transducer',
  'Power Amplifier',
  'Signal Conditioner',
  'Accelerometer',
  'Humidity Sensor',
] as const;
export type ComponentType = (typeof COMPONENT_TYPES)[number];

export const FAILURE_MODES = [
  'Thermal interface degradation',
  'Solder joint fatigue',
  'Dielectric breakdown',
  'Seal leakage',
  'Bond wire lift-off',
  'Capacitor ESR drift',
  'Mechanical resonance fracture',
  'Corrosion / moisture ingress',
] as const;
export type FailureMode = (typeof FAILURE_MODES)[number];

export interface EssComponent {
  id: string;
  /** Human-facing identifier, e.g. COMP-TEMP-1024. */
  componentId: string;
  type: ComponentType;
  manufacturer: string;
  partNumber: string;
  serialNumber: string;
  lotId: string;
  lotNumber: string;
  installationDate: ISODateString;
  operatingHours: number;
  status: HealthStatus;
  healthScore: number;
  riskScore: number;
  riskLevel: RiskLevel;
  anomalyScore: number;
  confidence: number;
  /** Probability of failure inside the prediction horizon, 0–1. */
  failureProbability: number;
  predictedFailureAt: ISODateString | null;
  /** Human phrasing of the window, e.g. "96–168 h". */
  failureWindow: string | null;
  potentialFailureMode: FailureMode | null;
  /** Channels currently outside their control limits. */
  degradedChannels: MeasurementType[];
  lastMeasurementAt: ISODateString;
  updatedAt: ISODateString;
}

export interface DegradationPoint {
  timestamp: ISODateString;
  /** Observed health. Null once the series crosses into the forecast region. */
  observed: number | null;
  /** Model output. Null for purely historical points. */
  predicted: number | null;
  confidenceLower: number | null;
  confidenceUpper: number | null;
  /** Threshold below which the part is considered failed. */
  failureThreshold: number;
}

export interface ComponentDetail extends EssComponent {
  degradation: DegradationPoint[];
  anomalyScoreSeries: { timestamp: ISODateString; score: number; threshold: number }[];
  featureImportance: FeatureContribution[];
}

export interface FeatureContribution {
  feature: string;
  /** Share of the score attributable to this feature, 0–1. */
  contribution: number;
  /** Signed SHAP-style value: positive pushes risk up. */
  impact: number;
  /** Current reading, pre-formatted with its unit. */
  value: string;
  channel: MeasurementType | null;
}
