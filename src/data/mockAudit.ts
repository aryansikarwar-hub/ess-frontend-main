import type { AuditAction, AuditEntry } from '@/types/audit';
import { hoursAgo, iso } from '@/utils/dateUtils';
import { rng } from '@/utils/random';

const random = rng(330099);

interface AuditSeed {
  action: AuditAction;
  actor: string;
  actorRole: string;
  resourceType: string;
  resourceId: string;
  hoursAgo: number;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  note?: string;
}

const SEEDS: AuditSeed[] = [
  {
    action: 'threshold.updated',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'Risk Threshold',
    resourceId: 'criticalAlertScore',
    hoursAgo: 46,
    before: { criticalAlertScore: '90', highMax: '84' },
    after: { criticalAlertScore: '85', highMax: '84' },
    note: 'Lowered following the Q2 escape review — three failures scored 86–89.',
  },
  {
    action: 'model.promoted',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'Model Version',
    resourceId: 'ESS-Degradation-LSTM v4.2.1',
    hoursAgo: 20,
    before: { productionVersion: 'v4.1.0', mae: '3.41' },
    after: { productionVersion: 'v4.2.1', mae: '2.87' },
  },
  {
    action: 'user.role_changed',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'User',
    resourceId: 'daniel.okoro@nexgen-aero.com',
    hoursAgo: 74,
    before: { role: 'Viewer' },
    after: { role: 'QA Engineer' },
    note: 'Completed ESS operator certification.',
  },
  {
    action: 'report.generated',
    actor: 'Helena Vogt',
    actorRole: 'QA Manager',
    resourceType: 'Report',
    resourceId: 'RPT-2026-2404',
    hoursAgo: 14,
    before: null,
    after: { type: 'Executive Summary', scope: 'MS-Halo', formats: 'pdf, xlsx' },
  },
  {
    action: 'alert.acknowledged',
    actor: 'Chen Wei',
    actorRole: 'Reliability Engineer',
    resourceType: 'Alert',
    resourceId: 'ALT-2026-0714',
    hoursAgo: 52,
    before: { status: 'open' },
    after: { status: 'acknowledged' },
  },
  {
    action: 'investigation.approved',
    actor: 'Marcus Feld',
    actorRole: 'QA Manager',
    resourceType: 'Investigation',
    resourceId: 'CASE-2026-143',
    hoursAgo: 108,
    before: { status: 'Resolved' },
    after: { status: 'Approved', approvedBy: 'Marcus Feld' },
  },
  {
    action: 'settings.updated',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'AI Settings',
    resourceId: 'minimumConfidence',
    hoursAgo: 130,
    before: { minimumConfidence: '0.60', autoGenerateRecommendations: 'false' },
    after: { minimumConfidence: '0.70', autoGenerateRecommendations: 'true' },
  },
  {
    action: 'ingestion.completed',
    actor: 'Sofia Almeida',
    actorRole: 'QA Engineer',
    resourceType: 'Upload',
    resourceId: 'ess_lot_2026_011_thermal.csv',
    hoursAgo: 11,
    before: null,
    after: { records: '18420', rejected: '42', qualityScore: '96.4' },
  },
  {
    action: 'user.invited',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'User',
    resourceId: 'luca.moretti@nexgen-aero.com',
    hoursAgo: 144,
    before: null,
    after: { role: 'QA Engineer', department: 'Environmental Test Lab' },
  },
  {
    action: 'user.suspended',
    actor: 'Anita Raghavan',
    actorRole: 'Administrator',
    resourceType: 'User',
    resourceId: 'grace.lindqvist@nexgen-aero.com',
    hoursAgo: 1536,
    before: { status: 'Active' },
    after: { status: 'Suspended' },
    note: 'Programme access ended; account retained for audit continuity.',
  },
];

export const mockAuditTrail: AuditEntry[] = SEEDS.map((seed, index) => ({
  id: `aud-${String(index + 1).padStart(4, '0')}`,
  action: seed.action,
  actor: seed.actor,
  actorRole: seed.actorRole,
  resourceType: seed.resourceType,
  resourceId: seed.resourceId,
  timestamp: iso(hoursAgo(seed.hoursAgo)),
  ipAddress: `10.42.${random.int(1, 24)}.${random.int(2, 250)}`,
  before: seed.before,
  after: seed.after,
  note: seed.note,
})).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

export function auditForResource(resourceId: string): AuditEntry[] {
  return mockAuditTrail.filter((entry) => entry.resourceId === resourceId);
}
