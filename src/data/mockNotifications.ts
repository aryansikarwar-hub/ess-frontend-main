import type { AppNotification, NotificationCategory, NotificationCounts } from '@/types/notification';
import { hoursAgo, iso } from '@/utils/dateUtils';
import { rng } from '@/utils/random';

const random = rng(119933);

interface Seed {
  category: NotificationCategory;
  title: string;
  message: string;
  href: string | null;
  source: string;
  actor: string | null;
  hoursAgo: number;
  read: boolean;
}

const SEEDS: Seed[] = [
  {
    category: 'critical',
    title: 'Seal integrity breach predicted — COMP-PRES-4012',
    message: 'Cavity pressure decaying at 2.1 kPa/cycle against a 0.4 kPa limit. Containment failure expected within 24 hours.',
    href: '/components/COMP-PRES-4012',
    source: 'Prediction Engine',
    actor: null,
    hoursAgo: 0.6,
    read: false,
  },
  {
    category: 'critical',
    title: 'Abnormal temperature drift — COMP-TEMP-1024',
    message: 'Risk score raised to 87. Recommended action: inspect thermal interface and repeat ESS cycle within 24 hours.',
    href: '/components/COMP-TEMP-1024',
    source: 'Risk Engine',
    actor: null,
    hoursAgo: 2.1,
    read: false,
  },
  {
    category: 'warning',
    title: 'Resonant amplitude approaching limit — COMP-VIB-2048',
    message: 'RMS amplitude up 1.32 g across five cycles, peak migrating toward the 640 Hz structural mode.',
    href: '/components/COMP-VIB-2048',
    source: 'Anomaly Detector',
    actor: null,
    hoursAgo: 4.4,
    read: false,
  },
  {
    category: 'warning',
    title: 'LOT-2026-004 health below monitoring threshold',
    message: 'Lot average health fell to 48.3%. 11 components now sit in the critical risk band.',
    href: '/lots/lot-004',
    source: 'Risk Engine',
    actor: null,
    hoursAgo: 7.8,
    read: false,
  },
  {
    category: 'information',
    title: 'Investigation CASE-2026-142 assigned to you',
    message: 'Marcus Feld assigned the pressure transducer seal investigation with a 48-hour due date.',
    href: '/investigations',
    source: 'Case Management',
    actor: 'Marcus Feld',
    hoursAgo: 9.2,
    read: false,
  },
  {
    category: 'system',
    title: 'Ingestion completed — ess_lot_2026_011_thermal.csv',
    message: '18,420 records processed, 42 rejected at validation. Data quality score 96.4.',
    href: '/data-ingestion',
    source: 'Ingestion Pipeline',
    actor: 'Sofia Almeida',
    hoursAgo: 11.5,
    read: true,
  },
  {
    category: 'information',
    title: 'Executive summary ready — MS-Halo',
    message: 'RPT-2026-2404 finished generating. PDF and XLSX are available for download.',
    href: '/reports',
    source: 'Reporting',
    actor: 'Helena Vogt',
    hoursAgo: 14,
    read: true,
  },
  {
    category: 'system',
    title: 'Model ESS-Degradation-LSTM v4.2.1 promoted to production',
    message: 'MAE improved from 3.41 to 2.87 on the holdout set. Promoted by Anita Raghavan.',
    href: '/mlops',
    source: 'Model Registry',
    actor: 'Anita Raghavan',
    hoursAgo: 20,
    read: true,
  },
  {
    category: 'warning',
    title: 'Data drift detected — vibration channel',
    message: 'PSI 0.24 against a 0.20 threshold on the vibration feature group for ESS-Anomaly-IF.',
    href: '/mlops',
    source: 'Drift Monitor',
    actor: null,
    hoursAgo: 26,
    read: true,
  },
  {
    category: 'critical',
    title: 'Capacitor ESR drift — COMP-VOLT-3021',
    message: 'Output ripple widened to ±0.086 V. Forecast health at 168 h is 62%.',
    href: '/components/COMP-VOLT-3021',
    source: 'Prediction Engine',
    actor: null,
    hoursAgo: 31,
    read: true,
  },
  {
    category: 'system',
    title: 'Redis cache latency elevated',
    message: 'p95 latency 84 ms against a 40 ms baseline for 12 minutes. Auto-recovered.',
    href: '/admin/system-health',
    source: 'System Health',
    actor: null,
    hoursAgo: 38,
    read: true,
  },
  {
    category: 'information',
    title: 'Risk threshold updated',
    message: 'Critical alert score changed from 90 to 85 by Anita Raghavan.',
    href: '/admin/settings',
    source: 'Settings',
    actor: 'Anita Raghavan',
    hoursAgo: 46,
    read: true,
  },
  {
    category: 'information',
    title: 'Alert ALT-2026-0714 acknowledged',
    message: 'Chen Wei acknowledged the regulation envelope excursion on LOT-2026-009.',
    href: '/risk-alerts',
    source: 'Alerting',
    actor: 'Chen Wei',
    hoursAgo: 52,
    read: true,
  },
  {
    category: 'system',
    title: 'Scheduled retraining completed',
    message: 'ESS-Risk-GBM v2.8.0 retrained on 1.42 M rows. F1 improved to 0.913.',
    href: '/mlops',
    source: 'Training Orchestrator',
    actor: null,
    hoursAgo: 61,
    read: true,
  },
  {
    category: 'warning',
    title: '3 uploads failed validation',
    message: 'Voltage column contained non-numeric values in ess_lot_2026_012_batch_a.xlsx.',
    href: '/data-ingestion',
    source: 'Ingestion Pipeline',
    actor: 'Tomas Bergström',
    hoursAgo: 70,
    read: true,
  },
];

export const mockNotifications: AppNotification[] = SEEDS.map((seed, index) => ({
  id: `ntf-${String(index + 1).padStart(3, '0')}`,
  category: seed.category,
  title: seed.title,
  message: seed.message,
  createdAt: iso(hoursAgo(seed.hoursAgo)),
  read: seed.read,
  href: seed.href,
  source: seed.source,
  actor: seed.actor,
  metadata: { channel: random.pick(['in-app', 'in-app', 'email']) },
}));

export function countNotifications(items: AppNotification[]): NotificationCounts {
  return {
    total: items.length,
    unread: items.filter((item) => !item.read).length,
    critical: items.filter((item) => item.category === 'critical').length,
    warning: items.filter((item) => item.category === 'warning').length,
    information: items.filter((item) => item.category === 'information').length,
    system: items.filter((item) => item.category === 'system').length,
  };
}
