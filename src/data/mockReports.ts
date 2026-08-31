import type { Report, ReportFormat, ReportStatus, ReportType } from '@/types/report';
import { REPORT_TYPE_LABELS, REPORT_TYPES } from '@/types/report';
import { daysAgo, hoursAgo, iso } from '@/utils/dateUtils';
import { rng } from '@/utils/random';
import { mockLots } from './mockLots';
import { mockUsers } from './mockUsers';

const random = rng(662211);

const FORMAT_SETS: ReportFormat[][] = [
  ['pdf'],
  ['pdf', 'xlsx'],
  ['pdf', 'xlsx', 'csv'],
  ['xlsx', 'csv'],
];

function scopeFor(type: ReportType): string {
  switch (type) {
    case 'lot-health':
      return random.pick(mockLots).lotNumber;
    case 'component-risk':
      return 'All components — risk ≥ high';
    case 'anomaly':
      return 'All models, all lots';
    case 'prediction':
      return '168 h horizon, confidence ≥ 0.70';
    case 'executive-summary':
      return random.pick(['NL-Falcon', 'CD-Sentinel', 'MS-Halo', 'OD-Vector']);
    case 'audit':
      return 'Platform-wide';
    case 'model-performance':
      return 'ESS-Degradation-LSTM v4.2.1';
    default:
      return 'Platform-wide';
  }
}

let sequence = 2400;

function buildReport(index: number): Report {
  const type = REPORT_TYPES[index % REPORT_TYPES.length] as ReportType;
  const ageHours = index * 7 + random.int(1, 6);

  // The two newest rows are deliberately mid-flight so the table shows the
  // queued → generating → ready progression without needing a live backend.
  const status: ReportStatus =
    index === 0 ? 'generating' : index === 1 ? 'queued' : index === 6 ? 'failed' : 'ready';

  const progress = status === 'generating' ? 62 : status === 'queued' ? 0 : 100;
  const periodDays = random.pick([7, 14, 30, 30, 90]);

  sequence += 1;

  return {
    id: `rpt-${sequence}`,
    reportId: `RPT-2026-${sequence}`,
    name: `${REPORT_TYPE_LABELS[type]} — ${scopeFor(type)}`,
    type,
    createdBy: random.pick(mockUsers.filter((user) => user.status === 'active')).name,
    createdAt: iso(hoursAgo(ageHours)),
    completedAt: status === 'ready' ? iso(hoursAgo(Math.max(0.2, ageHours - 0.4))) : null,
    status,
    progress,
    formats: random.pick(FORMAT_SETS),
    sizeBytes: status === 'ready' ? random.int(180_000, 9_400_000) : null,
    scope: scopeFor(type),
    periodFrom: iso(daysAgo(periodDays)),
    periodTo: iso(daysAgo(0)),
    errorMessage:
      status === 'failed'
        ? 'Source dataset incomplete — 4 of 96 components had no post-screen parametric records.'
        : undefined,
  };
}

export const mockReports: Report[] = Array.from({ length: 26 }, (_, index) => buildReport(index));

export const reportById = new Map<string, Report>(mockReports.map((report) => [report.reportId, report]));
