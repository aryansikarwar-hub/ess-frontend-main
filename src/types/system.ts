import type { ISODateString } from './common';

export const SERVICE_STATUSES = ['operational', 'warning', 'critical', 'offline'] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

export interface ServiceHealth {
  id: string;
  name: string;
  description: string;
  status: ServiceStatus;
  /** p95 response time in milliseconds. */
  latencyMs: number;
  cpuPercent: number;
  memoryPercent: number;
  requestsPerMinute: number;
  errorRate: number;
  uptimePercent: number;
  version: string;
  lastCheckedAt: ISODateString;
  /** Recent latency samples for the inline sparkline. */
  latencyHistory: number[];
}

export interface SystemHealth {
  status: ServiceStatus;
  services: ServiceHealth[];
  incidentCount: number;
  lastIncidentAt: ISODateString | null;
  checkedAt: ISODateString;
}

/* -------------------------------------------------------------------------- */
/* Platform settings                                                          */
/* -------------------------------------------------------------------------- */

export interface RiskThresholds {
  lowMax: number;
  mediumMax: number;
  highMax: number;
  criticalAlertScore: number;
  healthWarningBelow: number;
  healthCriticalBelow: number;
  anomalyScoreThreshold: number;
}

export interface AiSettings {
  predictionModel: string;
  anomalyModel: string;
  minimumConfidence: number;
  predictionHorizonHours: number;
  autoGenerateRecommendations: boolean;
  /** Recommendations are never executed without a human decision. */
  requireHumanApproval: true;
  driftAlertThreshold: number;
  retrainingCadenceDays: number;
}

export interface NotificationSettings {
  emailDigest: 'off' | 'daily' | 'weekly';
  criticalEmail: boolean;
  criticalInApp: boolean;
  warningInApp: boolean;
  anomalyDigest: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface DataSettings {
  retentionDays: number;
  maxUploadSizeMb: number;
  allowedFormats: string[];
  autoValidate: boolean;
  rejectBelowQualityScore: number;
  duplicateStrategy: 'reject' | 'overwrite' | 'version';
}

export interface SecuritySettings {
  enforceMfa: boolean;
  sessionIdleMinutes: number;
  passwordRotationDays: number;
  allowedIpRanges: string[];
  auditRetentionDays: number;
}

export interface GeneralSettings {
  organisationName: string;
  defaultProgramme: string;
  timezone: string;
  dateFormat: string;
  units: 'metric' | 'imperial';
  language: string;
}

export interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system';
  density: 'comfortable' | 'compact';
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
}

export interface PlatformSettings {
  general: GeneralSettings;
  notifications: NotificationSettings;
  riskThresholds: RiskThresholds;
  ai: AiSettings;
  data: DataSettings;
  security: SecuritySettings;
  appearance: AppearanceSettings;
}
