import type { PlatformSettings, ServiceHealth, ServiceStatus, SystemHealth } from '@/types/system';
import { hoursAgo, iso, NOW } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';

const random = rng(775511);

interface ServiceSeed {
  id: string;
  name: string;
  description: string;
  status: ServiceStatus;
  latencyMs: number;
  cpu: number;
  memory: number;
  rpm: number;
  errorRate: number;
  uptime: number;
  version: string;
}

const SERVICE_SEEDS: ServiceSeed[] = [
  { id: 'svc-gateway', name: 'API Gateway', description: 'Edge routing, authentication and rate limiting for every client request.', status: 'operational', latencyMs: 42, cpu: 34, memory: 51, rpm: 8420, errorRate: 0.0012, uptime: 99.98, version: '3.4.2' },
  { id: 'svc-core', name: 'Core Services', description: 'Lot, component, measurement and reporting domain services.', status: 'operational', latencyMs: 68, cpu: 46, memory: 62, rpm: 6140, errorRate: 0.0021, uptime: 99.95, version: '5.1.0' },
  { id: 'svc-ai', name: 'AI Service', description: 'Degradation forecasting, anomaly detection and risk scoring inference.', status: 'warning', latencyMs: 412, cpu: 78, memory: 84, rpm: 1180, errorRate: 0.0184, uptime: 99.41, version: '2.9.3' },
  { id: 'svc-db', name: 'Database', description: 'Primary time-series and relational store with a hot standby replica.', status: 'operational', latencyMs: 12, cpu: 41, memory: 68, rpm: 24_800, errorRate: 0.0004, uptime: 99.99, version: '16.3' },
  { id: 'svc-cache', name: 'Redis', description: 'Query result cache, session store and pipeline job queue.', status: 'warning', latencyMs: 84, cpu: 29, memory: 74, rpm: 41_200, errorRate: 0.0031, uptime: 99.87, version: '7.2.5' },
  { id: 'svc-storage', name: 'File Storage', description: 'Raw ESS uploads, generated reports and model artefacts.', status: 'operational', latencyMs: 96, cpu: 18, memory: 34, rpm: 640, errorRate: 0.0008, uptime: 99.97, version: '2.2.1' },
  { id: 'svc-workers', name: 'Workers', description: 'Ingestion pipeline, feature extraction and scheduled report generation.', status: 'operational', latencyMs: 210, cpu: 62, memory: 58, rpm: 380, errorRate: 0.0042, uptime: 99.92, version: '4.0.8' },
];

export const mockServices: ServiceHealth[] = SERVICE_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  description: seed.description,
  status: seed.status,
  latencyMs: seed.latencyMs,
  cpuPercent: seed.cpu,
  memoryPercent: seed.memory,
  requestsPerMinute: seed.rpm,
  errorRate: seed.errorRate,
  uptimePercent: seed.uptime,
  version: seed.version,
  lastCheckedAt: iso(new Date(NOW.getTime() - 18_000)),
  latencyHistory: Array.from({ length: 24 }, (_, index) =>
    Math.round(clamp(seed.latencyMs * (0.82 + (index / 23) * 0.3) + random.normal(0, seed.latencyMs * 0.09), 1, 4000)),
  ),
}));

/** The worst service determines the platform status — never the average. */
function worstStatus(services: ServiceHealth[]): ServiceStatus {
  const order: ServiceStatus[] = ['offline', 'critical', 'warning', 'operational'];
  return order.find((status) => services.some((service) => service.status === status)) ?? 'operational';
}

export const mockSystemHealth: SystemHealth = {
  status: worstStatus(mockServices),
  services: mockServices,
  incidentCount: 2,
  lastIncidentAt: iso(hoursAgo(38)),
  checkedAt: iso(new Date(NOW.getTime() - 18_000)),
};

/** Composite 0–100 score shown as the "System Health" KPI on the dashboard. */
export const systemHealthScore = roundTo(
  mockServices.reduce((sum, service) => {
    const penalty = service.status === 'operational' ? 0 : service.status === 'warning' ? 8 : 26;
    return sum + (service.uptimePercent - penalty);
  }, 0) / mockServices.length,
  1,
);

export const mockSettings: PlatformSettings = {
  general: {
    organisationName: 'Nexgen Aerospace — Environmental Test Division',
    defaultProgramme: 'NL-Falcon',
    timezone: 'Europe/London',
    dateFormat: 'dd MMM yyyy',
    units: 'metric',
    language: 'en-GB',
  },
  notifications: {
    emailDigest: 'daily',
    criticalEmail: true,
    criticalInApp: true,
    warningInApp: true,
    anomalyDigest: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '06:30',
  },
  riskThresholds: {
    lowMax: 39,
    mediumMax: 64,
    highMax: 84,
    criticalAlertScore: 85,
    healthWarningBelow: 70,
    healthCriticalBelow: 55,
    anomalyScoreThreshold: 0.62,
  },
  ai: {
    predictionModel: 'ESS-Degradation-LSTM v4.2.1',
    anomalyModel: 'ESS-Anomaly-IsolationForest v3.1.0',
    minimumConfidence: 0.7,
    predictionHorizonHours: 168,
    autoGenerateRecommendations: true,
    requireHumanApproval: true,
    driftAlertThreshold: 0.2,
    retrainingCadenceDays: 14,
  },
  data: {
    retentionDays: 1095,
    maxUploadSizeMb: 512,
    allowedFormats: ['csv', 'xlsx', 'json'],
    autoValidate: true,
    rejectBelowQualityScore: 80,
    duplicateStrategy: 'version',
  },
  security: {
    enforceMfa: true,
    sessionIdleMinutes: 30,
    passwordRotationDays: 90,
    allowedIpRanges: ['10.42.0.0/16', '192.168.24.0/24'],
    auditRetentionDays: 2555,
  },
  appearance: {
    theme: 'system',
    density: 'compact',
    sidebarCollapsed: false,
    reducedMotion: false,
  },
};
