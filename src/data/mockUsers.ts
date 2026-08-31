import type { User, UserRole } from '@/types/user';
import { daysAgo, hoursAgo, iso } from '@/utils/dateUtils';

/**
 * Twelve accounts spanning every role, with realistic last-login spread so the
 * Users table exercises "active today", "stale" and "never signed in" states.
 */
export const mockUsers: User[] = [
  {
    id: 'usr-001',
    name: 'Anita Raghavan',
    email: 'anita.raghavan@nexgen-aero.com',
    role: 'admin',
    status: 'active',
    department: 'Quality Systems',
    employeeId: 'EMP-40118',
    lastLoginAt: iso(hoursAgo(2)),
    createdAt: iso(daysAgo(612)),
    mfaEnabled: true,
  },
  {
    id: 'usr-002',
    name: 'Marcus Feld',
    email: 'marcus.feld@nexgen-aero.com',
    role: 'qa-manager',
    status: 'active',
    department: 'Quality Assurance',
    employeeId: 'EMP-40233',
    lastLoginAt: iso(hoursAgo(5)),
    createdAt: iso(daysAgo(540)),
    mfaEnabled: true,
  },
  {
    id: 'usr-003',
    name: 'Priya Deshmukh',
    email: 'priya.deshmukh@nexgen-aero.com',
    role: 'reliability-engineer',
    status: 'active',
    department: 'Reliability Engineering',
    employeeId: 'EMP-40391',
    lastLoginAt: iso(hoursAgo(1)),
    createdAt: iso(daysAgo(486)),
    mfaEnabled: true,
  },
  {
    id: 'usr-004',
    name: 'Tomas Bergström',
    email: 'tomas.bergstrom@nexgen-aero.com',
    role: 'qa-engineer',
    status: 'active',
    department: 'Environmental Test Lab',
    employeeId: 'EMP-40412',
    lastLoginAt: iso(hoursAgo(9)),
    createdAt: iso(daysAgo(410)),
    mfaEnabled: false,
  },
  {
    id: 'usr-005',
    name: 'Chen Wei',
    email: 'chen.wei@nexgen-aero.com',
    role: 'reliability-engineer',
    status: 'active',
    department: 'Reliability Engineering',
    employeeId: 'EMP-40455',
    lastLoginAt: iso(hoursAgo(21)),
    createdAt: iso(daysAgo(388)),
    mfaEnabled: true,
  },
  {
    id: 'usr-006',
    name: 'Sofia Almeida',
    email: 'sofia.almeida@nexgen-aero.com',
    role: 'qa-engineer',
    status: 'active',
    department: 'Environmental Test Lab',
    employeeId: 'EMP-40507',
    lastLoginAt: iso(hoursAgo(4)),
    createdAt: iso(daysAgo(352)),
    mfaEnabled: true,
  },
  {
    id: 'usr-007',
    name: 'Daniel Okoro',
    email: 'daniel.okoro@nexgen-aero.com',
    role: 'qa-engineer',
    status: 'active',
    department: 'Quality Assurance',
    employeeId: 'EMP-40566',
    lastLoginAt: iso(daysAgo(3)),
    createdAt: iso(daysAgo(298)),
    mfaEnabled: false,
  },
  {
    id: 'usr-008',
    name: 'Helena Vogt',
    email: 'helena.vogt@nexgen-aero.com',
    role: 'qa-manager',
    status: 'active',
    department: 'Programme Management',
    employeeId: 'EMP-40618',
    lastLoginAt: iso(daysAgo(1)),
    createdAt: iso(daysAgo(265)),
    mfaEnabled: true,
  },
  {
    id: 'usr-009',
    name: 'Rajesh Kulkarni',
    email: 'rajesh.kulkarni@nexgen-aero.com',
    role: 'reliability-engineer',
    status: 'active',
    department: 'Reliability Engineering',
    employeeId: 'EMP-40702',
    lastLoginAt: iso(hoursAgo(30)),
    createdAt: iso(daysAgo(221)),
    mfaEnabled: true,
  },
  {
    id: 'usr-010',
    name: 'Emily Carter',
    email: 'emily.carter@nexgen-aero.com',
    role: 'viewer',
    status: 'active',
    department: 'Customer Programmes',
    employeeId: 'EMP-40788',
    lastLoginAt: iso(daysAgo(12)),
    createdAt: iso(daysAgo(180)),
    mfaEnabled: false,
  },
  {
    id: 'usr-011',
    name: 'Luca Moretti',
    email: 'luca.moretti@nexgen-aero.com',
    role: 'qa-engineer',
    status: 'invited',
    department: 'Environmental Test Lab',
    employeeId: 'EMP-40841',
    lastLoginAt: null,
    createdAt: iso(daysAgo(6)),
    mfaEnabled: false,
  },
  {
    id: 'usr-012',
    name: 'Grace Lindqvist',
    email: 'grace.lindqvist@nexgen-aero.com',
    role: 'viewer',
    status: 'suspended',
    department: 'Customer Programmes',
    employeeId: 'EMP-40119',
    lastLoginAt: iso(daysAgo(64)),
    createdAt: iso(daysAgo(455)),
    mfaEnabled: false,
  },
];

/** The account the demo signs in as. Swap freely to preview each role's UI. */
export const DEMO_USER_ID = 'usr-003';

export const mockCurrentUser: User = mockUsers.find((user) => user.id === DEMO_USER_ID) ?? (mockUsers[0] as User);

export function usersByRole(role: UserRole): User[] {
  return mockUsers.filter((user) => user.role === role);
}

/** Engineers eligible to own an investigation or an alert. */
export const assignableEngineers: User[] = mockUsers.filter(
  (user) => user.status === 'active' && user.role !== 'viewer',
);

export const userNames: string[] = mockUsers.map((user) => user.name);
