import type { ISODateString } from './common';

export const USER_ROLES = ['admin', 'qa-manager', 'qa-engineer', 'reliability-engineer', 'viewer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['active', 'invited', 'suspended', 'deactivated'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  department: string;
  /** Employee/badge identifier printed on ESS chamber logs. */
  employeeId: string;
  avatarUrl?: string;
  lastLoginAt: ISODateString | null;
  createdAt: ISODateString;
  mfaEnabled: boolean;
}

/**
 * Fine-grained capabilities. Components ask `can('lot:write')` rather than
 * `role === 'admin'`, so adding a role never means auditing every screen.
 */
export const PERMISSIONS = [
  'dashboard:read',
  'lot:read',
  'lot:write',
  'component:read',
  'ingestion:read',
  'ingestion:write',
  'prediction:read',
  'anomaly:read',
  'anomaly:resolve',
  'risk:read',
  'risk:acknowledge',
  'risk:assign',
  'investigation:read',
  'investigation:write',
  'investigation:approve',
  'analytics:read',
  'report:read',
  'report:generate',
  'mlops:read',
  'mlops:promote',
  'audit:read',
  'admin:users',
  'admin:settings',
  'admin:system',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  'qa-manager': 'QA Manager',
  'qa-engineer': 'QA Engineer',
  'reliability-engineer': 'Reliability Engineer',
  viewer: 'Viewer',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Full platform control including users, thresholds and model promotion.',
  'qa-manager': 'Approves investigations, generates reports and assigns work.',
  'qa-engineer': 'Runs ingestion, triages anomalies and works investigations.',
  'reliability-engineer': 'Owns predictive analysis, drift review and root cause.',
  viewer: 'Read-only access to dashboards, lots and published reports.',
};

/**
 * The single source of truth for RBAC in the UI. The backend enforces the same
 * matrix — this copy exists only to avoid rendering controls a user cannot use.
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  'qa-manager': [
    'dashboard:read',
    'lot:read',
    'lot:write',
    'component:read',
    'ingestion:read',
    'prediction:read',
    'anomaly:read',
    'anomaly:resolve',
    'risk:read',
    'risk:acknowledge',
    'risk:assign',
    'investigation:read',
    'investigation:write',
    'investigation:approve',
    'analytics:read',
    'report:read',
    'report:generate',
    'mlops:read',
    'audit:read',
  ],
  'qa-engineer': [
    'dashboard:read',
    'lot:read',
    'lot:write',
    'component:read',
    'ingestion:read',
    'ingestion:write',
    'prediction:read',
    'anomaly:read',
    'anomaly:resolve',
    'risk:read',
    'risk:acknowledge',
    'investigation:read',
    'investigation:write',
    'analytics:read',
    'report:read',
    'report:generate',
  ],
  'reliability-engineer': [
    'dashboard:read',
    'lot:read',
    'component:read',
    'ingestion:read',
    'prediction:read',
    'anomaly:read',
    'anomaly:resolve',
    'risk:read',
    'risk:acknowledge',
    'investigation:read',
    'investigation:write',
    'analytics:read',
    'report:read',
    'report:generate',
    'mlops:read',
  ],
  viewer: [
    'dashboard:read',
    'lot:read',
    'component:read',
    'prediction:read',
    'anomaly:read',
    'risk:read',
    'analytics:read',
    'report:read',
  ],
};
