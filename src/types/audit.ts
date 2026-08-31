import type { ISODateString } from './common';

export const AUDIT_ACTIONS = [
  'threshold.updated',
  'model.promoted',
  'user.role_changed',
  'user.invited',
  'user.suspended',
  'report.generated',
  'alert.acknowledged',
  'investigation.approved',
  'settings.updated',
  'ingestion.completed',
  'auth.login',
  'auth.logout',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  'threshold.updated': 'Risk threshold changed',
  'model.promoted': 'Model version updated',
  'user.role_changed': 'User role changed',
  'user.invited': 'User invited',
  'user.suspended': 'User suspended',
  'report.generated': 'Report generated',
  'alert.acknowledged': 'Alert acknowledged',
  'investigation.approved': 'Investigation approved',
  'settings.updated': 'Settings updated',
  'ingestion.completed': 'Data ingestion completed',
  'auth.login': 'User signed in',
  'auth.logout': 'User signed out',
};

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actor: string;
  actorRole: string;
  resourceType: string;
  resourceId: string;
  timestamp: ISODateString;
  ipAddress: string;
  /** Field-level diff. Null on create/delete, where only one side exists. */
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  note?: string;
}
