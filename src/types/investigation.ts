import type { ISODateString, Severity } from './common';

export const INVESTIGATION_STATUSES = [
  'open',
  'investigating',
  'action-required',
  'resolved',
  'approved',
  'closed',
] as const;
export type InvestigationStatus = (typeof INVESTIGATION_STATUSES)[number];

export const INVESTIGATION_STATUS_LABELS: Record<InvestigationStatus, string> = {
  open: 'Open',
  investigating: 'Investigating',
  'action-required': 'Action Required',
  resolved: 'Resolved',
  approved: 'Approved',
  closed: 'Closed',
};

/** Legal state machine. The UI offers only the transitions listed here. */
export const INVESTIGATION_TRANSITIONS: Record<InvestigationStatus, InvestigationStatus[]> = {
  open: ['investigating', 'closed'],
  investigating: ['action-required', 'resolved'],
  'action-required': ['investigating', 'resolved'],
  resolved: ['approved', 'investigating'],
  approved: ['closed'],
  closed: [],
};

export interface InvestigationNote {
  id: string;
  author: string;
  authorRole: string;
  createdAt: ISODateString;
  body: string;
  /** Status the case moved to with this note, if any. */
  statusChange: InvestigationStatus | null;
}

export interface Investigation {
  id: string;
  caseId: string;
  title: string;
  issue: string;
  severity: Severity;
  status: InvestigationStatus;
  componentId: string | null;
  componentType: string | null;
  lotId: string | null;
  lotNumber: string | null;
  anomalyId: string | null;
  assignedTo: string;
  assignedRole: string;
  openedBy: string;
  openedAt: ISODateString;
  dueDate: ISODateString;
  rootCause: string | null;
  resolution: string | null;
  approvedBy: string | null;
  approvedAt: ISODateString | null;
  closedAt: ISODateString | null;
  notes: InvestigationNote[];
}

export interface InvestigationDraft {
  title: string;
  issue: string;
  severity: Severity;
  componentId: string | null;
  lotId: string | null;
  anomalyId: string | null;
  assignedTo: string;
  dueDate: ISODateString;
}
