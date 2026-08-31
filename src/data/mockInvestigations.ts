import type { Severity } from '@/types/common';
import type { Investigation, InvestigationNote, InvestigationStatus } from '@/types/investigation';
import { daysAgo, hoursAgo, iso } from '@/utils/dateUtils';
import { rng } from '@/utils/random';
import { featuredComponents, criticalComponents } from './mockComponents';
import { assignableEngineers } from './mockUsers';

const random = rng(556677);

interface CaseSeed {
  componentId: string;
  title: string;
  issue: string;
  severity: Severity;
  status: InvestigationStatus;
  assignedTo: string;
  openedBy: string;
  openedHoursAgo: number;
  dueInHours: number;
  rootCause: string | null;
  resolution: string | null;
}

const CASE_SEEDS: CaseSeed[] = [
  {
    componentId: 'COMP-PRES-4012',
    title: 'Seal integrity failure on pressure transducer population',
    issue:
      'Cavity pressure on COMP-PRES-4012 is decaying at 2.1 kPa per cycle against a 0.4 kPa limit, with enclosure humidity rising in step. Two sibling units in the same lot show the same signature at a lower rate.',
    severity: 'critical',
    status: 'investigating',
    assignedTo: 'Priya Deshmukh',
    openedBy: 'Marcus Feld',
    openedHoursAgo: 9,
    dueInHours: 39,
    rootCause: null,
    resolution: null,
  },
  {
    componentId: 'COMP-TEMP-1024',
    title: 'Thermal interface degradation — ACM-7400 thermal sensors',
    issue:
      'Junction temperature climbing 4.8 °C per 24 hours at a fixed chamber set point. Thermal stress accumulation has crossed the fatigue budget for the completed cycle count.',
    severity: 'critical',
    status: 'action-required',
    assignedTo: 'Chen Wei',
    openedBy: 'Priya Deshmukh',
    openedHoursAgo: 32,
    dueInHours: -4,
    rootCause: 'Thermal interface material batch showing reduced conductance after 60 thermal cycles.',
    resolution: null,
  },
  {
    componentId: 'COMP-VIB-2048',
    title: 'Resonant amplitude growth during axis sweep',
    issue:
      'Vibration RMS increased 1.32 g over five cycles with the spectral peak migrating toward the 640 Hz structural mode.',
    severity: 'warning',
    status: 'resolved',
    assignedTo: 'Rajesh Kulkarni',
    openedBy: 'Sofia Almeida',
    openedHoursAgo: 96,
    dueInHours: -48,
    rootCause: 'Mounting torque below specification on the secondary bracket, allowing the assembly to couple with the fixture mode.',
    resolution: 'Bracket re-torqued to 2.4 Nm and the axis sweep repeated. Amplitude returned to 4.1 g RMS, inside limits.',
  },
  {
    componentId: 'COMP-VOLT-3021',
    title: 'Capacitor ESR drift in voltage regulator population',
    issue: 'Output ripple widened to ±0.086 V, approximately triple the pre-screen baseline, correlating with chamber ramp rate rather than load.',
    severity: 'warning',
    status: 'approved',
    assignedTo: 'Chen Wei',
    openedBy: 'Marcus Feld',
    openedHoursAgo: 168,
    dueInHours: -96,
    rootCause: 'Output capacitor from a single supplier date code exhibits accelerated ESR growth below −30 °C.',
    resolution: 'Date code quarantined, 14 affected units reworked with the qualified alternate part. Supplier corrective action raised.',
  },
];

const NOTE_TEMPLATES: { body: string; statusChange: InvestigationStatus | null }[] = [
  { body: 'Case opened from a critical anomaly detection. Assigned for triage.', statusChange: 'open' },
  { body: 'Pulled the raw chamber log for the affected dwell periods. Chamber set point was stable throughout, so this is component-side rather than an environmental artefact.', statusChange: 'investigating' },
  { body: 'Cross-checked the two sibling units in the same lot. Both show the same signature at roughly 40% of the rate, which points at a batch-level contributor rather than a single defective part.', statusChange: null },
  { body: 'Requested a physical inspection from the test lab. Holding the lot pending results.', statusChange: 'action-required' },
];

function buildNotes(seed: CaseSeed, caseId: string): InvestigationNote[] {
  const statusIndex = ['open', 'investigating', 'action-required', 'resolved', 'approved', 'closed'].indexOf(
    seed.status,
  );
  const count = Math.min(NOTE_TEMPLATES.length, Math.max(1, statusIndex + 1));

  const notes: InvestigationNote[] = NOTE_TEMPLATES.slice(0, count).map((template, index) => {
    const author = index === 0 ? seed.openedBy : seed.assignedTo;
    const user = assignableEngineers.find((entry) => entry.name === author);
    return {
      id: `${caseId}-note-${index}`,
      author,
      authorRole: user?.role ?? 'qa-engineer',
      createdAt: iso(hoursAgo(seed.openedHoursAgo - index * 4)),
      body: template.body,
      statusChange: template.statusChange,
    };
  });

  if (seed.resolution) {
    notes.push({
      id: `${caseId}-note-resolution`,
      author: seed.assignedTo,
      authorRole: 'reliability-engineer',
      createdAt: iso(hoursAgo(Math.max(1, seed.openedHoursAgo - 20))),
      body: seed.resolution,
      statusChange: 'resolved',
    });
  }

  return notes;
}

export const mockInvestigations: Investigation[] = CASE_SEEDS.map((seed, index) => {
  const component = featuredComponents.find((entry) => entry.componentId === seed.componentId);
  const caseId = `CASE-2026-${140 + index}`;
  const approved = seed.status === 'approved' || seed.status === 'closed';

  return {
    id: `inv-${String(index + 1).padStart(3, '0')}`,
    caseId,
    title: seed.title,
    issue: seed.issue,
    severity: seed.severity,
    status: seed.status,
    componentId: seed.componentId,
    componentType: component?.type ?? null,
    lotId: component?.lotId ?? null,
    lotNumber: component?.lotNumber ?? null,
    anomalyId: `ANM-2026-${4101 + index}`,
    assignedTo: seed.assignedTo,
    assignedRole: assignableEngineers.find((user) => user.name === seed.assignedTo)?.role ?? 'qa-engineer',
    openedBy: seed.openedBy,
    openedAt: iso(hoursAgo(seed.openedHoursAgo)),
    dueDate: iso(new Date(Date.now() + seed.dueInHours * 3600_000)),
    rootCause: seed.rootCause,
    resolution: seed.resolution,
    approvedBy: approved ? 'Marcus Feld' : null,
    approvedAt: approved ? iso(hoursAgo(Math.max(1, seed.openedHoursAgo - 60))) : null,
    closedAt: seed.status === 'closed' ? iso(hoursAgo(Math.max(1, seed.openedHoursAgo - 70))) : null,
    notes: buildNotes(seed, caseId),
  } satisfies Investigation;
});

// A few lower-priority cases so the board has volume in every column.
const filler = criticalComponents.slice(4, 12).map((component, index) => {
  const caseId = `CASE-2026-${150 + index}`;
  const status = (['open', 'investigating', 'resolved', 'closed'] as const)[index % 4] as InvestigationStatus;

  return {
    id: `inv-${String(index + 5).padStart(3, '0')}`,
    caseId,
    title: `${component.potentialFailureMode ?? 'Parametric excursion'} — ${component.componentId}`,
    issue: `${component.type} in ${component.lotNumber} flagged at risk score ${component.riskScore} with an anomaly score of ${component.anomalyScore.toFixed(2)}.`,
    severity: (component.riskLevel === 'critical' ? 'critical' : 'warning') as Severity,
    status,
    componentId: component.componentId,
    componentType: component.type,
    lotId: component.lotId,
    lotNumber: component.lotNumber,
    anomalyId: null,
    assignedTo: random.pick(assignableEngineers).name,
    assignedRole: 'qa-engineer',
    openedBy: 'Marcus Feld',
    openedAt: iso(daysAgo(index + 2)),
    dueDate: iso(daysAgo(index - 3)),
    rootCause: status === 'resolved' || status === 'closed' ? 'Confirmed batch-level parametric shift.' : null,
    resolution: status === 'resolved' || status === 'closed' ? 'Affected units reworked and re-screened; lot released with a deviation note.' : null,
    approvedBy: status === 'closed' ? 'Helena Vogt' : null,
    approvedAt: status === 'closed' ? iso(daysAgo(index)) : null,
    closedAt: status === 'closed' ? iso(daysAgo(index)) : null,
    notes: [],
  } satisfies Investigation;
});

mockInvestigations.push(...filler);

export const investigationById = new Map<string, Investigation>(
  mockInvestigations.map((investigation) => [investigation.caseId, investigation]),
);
