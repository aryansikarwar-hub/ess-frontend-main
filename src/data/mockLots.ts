import type { EssProfile, Lot, LotSummary, LotTimelineEntry, TestStatus } from '@/types/lot';
import { ESS_PROFILES } from '@/types/lot';
import { daysAgo, hoursAgo, iso, NOW } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { healthStatusFromScore, riskLevelFromScore } from '@/utils/riskUtils';
import { mockUsers } from './mockUsers';

const random = rng(20260101);

interface LotSeed {
  suffix: string;
  product: string;
  productCode: string;
  customer: string;
  programme: string;
  health: number;
  risk: number;
  componentCount: number;
  daysAgoTested: number;
  testStatus: TestStatus;
  profileIndex: number;
}

/**
 * Hand-authored seeds rather than a pure loop: the demo needs a believable
 * spread — two lots in trouble, one mid-screen, one aborted — and a random
 * generator alone tends to produce twelve indistinguishable rows.
 */
const LOT_SEEDS: LotSeed[] = [
  { suffix: '001', product: 'Avionics Control Module', productCode: 'ACM-7400', customer: 'Northline Aerospace', programme: 'NL-Falcon', health: 92.4, risk: 21, componentCount: 96, daysAgoTested: 41, testStatus: 'completed', profileIndex: 0 },
  { suffix: '002', product: 'Power Distribution Unit', productCode: 'PDU-2210', customer: 'Northline Aerospace', programme: 'NL-Falcon', health: 78.1, risk: 54, componentCount: 84, daysAgoTested: 34, testStatus: 'completed', profileIndex: 3 },
  { suffix: '003', product: 'Inertial Measurement Unit', productCode: 'IMU-9130', customer: 'Cardinal Defence', programme: 'CD-Sentinel', health: 61.7, risk: 78, componentCount: 72, daysAgoTested: 27, testStatus: 'completed', profileIndex: 2 },
  { suffix: '004', product: 'Thermal Management Board', productCode: 'TMB-5502', customer: 'Cardinal Defence', programme: 'CD-Sentinel', health: 48.3, risk: 91, componentCount: 64, daysAgoTested: 19, testStatus: 'completed', profileIndex: 4 },
  { suffix: '005', product: 'Signal Conditioning Array', productCode: 'SCA-3080', customer: 'Meridian Systems', programme: 'MS-Halo', health: 88.9, risk: 28, componentCount: 108, daysAgoTested: 15, testStatus: 'completed', profileIndex: 1 },
  { suffix: '006', product: 'Avionics Control Module', productCode: 'ACM-7400', customer: 'Northline Aerospace', programme: 'NL-Falcon', health: 83.6, risk: 39, componentCount: 96, daysAgoTested: 12, testStatus: 'completed', profileIndex: 0 },
  { suffix: '007', product: 'Flight Data Recorder', productCode: 'FDR-1180', customer: 'Meridian Systems', programme: 'MS-Halo', health: 71.2, risk: 63, componentCount: 56, daysAgoTested: 9, testStatus: 'completed', profileIndex: 3 },
  { suffix: '008', product: 'Power Distribution Unit', productCode: 'PDU-2210', customer: 'Orbital Dynamics', programme: 'OD-Vector', health: 90.1, risk: 24, componentCount: 84, daysAgoTested: 7, testStatus: 'completed', profileIndex: 0 },
  { suffix: '009', product: 'Inertial Measurement Unit', productCode: 'IMU-9130', customer: 'Cardinal Defence', programme: 'CD-Sentinel', health: 66.4, risk: 72, componentCount: 72, daysAgoTested: 5, testStatus: 'completed', profileIndex: 2 },
  { suffix: '010', product: 'Environmental Sensor Pod', productCode: 'ESP-6640', customer: 'Orbital Dynamics', programme: 'OD-Vector', health: 85.5, risk: 33, componentCount: 48, daysAgoTested: 3, testStatus: 'completed', profileIndex: 1 },
  { suffix: '011', product: 'Thermal Management Board', productCode: 'TMB-5502', customer: 'Meridian Systems', programme: 'MS-Halo', health: 74.8, risk: 58, componentCount: 64, daysAgoTested: 1, testStatus: 'in-progress', profileIndex: 4 },
  { suffix: '012', product: 'Signal Conditioning Array', productCode: 'SCA-3080', customer: 'Orbital Dynamics', programme: 'OD-Vector', health: 80.2, risk: 44, componentCount: 108, daysAgoTested: 0, testStatus: 'scheduled', profileIndex: 1 },
];

function buildLot(seed: LotSeed, index: number): Lot {
  const health = seed.health;
  const risk = seed.risk;
  const cyclesPlanned = 120 + index * 8;
  const inProgress = seed.testStatus === 'in-progress';
  const scheduled = seed.testStatus === 'scheduled';

  const anomalyCount = scheduled ? 0 : Math.round((100 - health) * 0.62 + random.int(0, 6));
  const criticalAnomalyCount = scheduled ? 0 : Math.round(anomalyCount * (risk / 220));

  return {
    id: `lot-${seed.suffix}`,
    lotNumber: `LOT-2026-${seed.suffix}`,
    product: seed.product,
    productCode: seed.productCode,
    batch: `B-${2026}${String(index + 3).padStart(2, '0')}-${String(random.int(100, 999))}`,
    customer: seed.customer,
    programme: seed.programme,
    essProfile: ESS_PROFILES[seed.profileIndex] as EssProfile,
    chamberId: `CH-${String((index % 4) + 1).padStart(2, '0')}`,
    componentCount: seed.componentCount,
    testDate: iso(daysAgo(seed.daysAgoTested)),
    testCompletedAt: seed.testStatus === 'completed' ? iso(daysAgo(Math.max(0, seed.daysAgoTested - 2))) : null,
    testStatus: seed.testStatus,
    status: scheduled ? 'monitoring' : healthStatusFromScore(health),
    healthScore: roundTo(health, 1),
    riskScore: risk,
    riskLevel: riskLevelFromScore(risk),
    anomalyCount,
    criticalAnomalyCount,
    predictionConfidence: scheduled ? 0 : roundTo(clamp(0.72 + (health / 100) * 0.22, 0, 0.98), 2),
    yieldPercent: scheduled ? 0 : roundTo(clamp(health + random.float(-3, 5), 40, 99.8), 1),
    cyclesCompleted: scheduled ? 0 : inProgress ? Math.round(cyclesPlanned * 0.42) : cyclesPlanned,
    cyclesPlanned,
    owner: (mockUsers[(index % 6) + 1] ?? mockUsers[0])!.name,
    updatedAt: iso(hoursAgo(index * 3 + 1)),
  };
}

export const mockLots: Lot[] = LOT_SEEDS.map(buildLot);

export const lotById = new Map<string, Lot>(mockLots.map((lot) => [lot.id, lot]));
export const lotByNumber = new Map<string, Lot>(mockLots.map((lot) => [lot.lotNumber, lot]));

/** Accepts either the internal id or the human lot number. */
export function findLot(identifier: string): Lot | undefined {
  return lotById.get(identifier) ?? lotByNumber.get(identifier);
}

export function buildLotSummary(lot: Lot, componentsAtRisk: number, componentsHealthy: number): LotSummary {
  return {
    lotId: lot.id,
    healthScore: lot.healthScore,
    healthTrend: roundTo(random.float(-4.5, 2.5), 1),
    riskScore: lot.riskScore,
    riskTrend: roundTo(random.float(-3, 6), 1),
    anomalyCount: lot.anomalyCount,
    openAnomalyCount: Math.round(lot.anomalyCount * 0.34),
    predictionConfidence: lot.predictionConfidence,
    componentsAtRisk,
    componentsHealthy,
    meanTimeToFailureHours: lot.riskScore > 60 ? random.int(96, 620) : null,
    dataCompleteness: roundTo(clamp(99.4 - lot.riskScore * 0.05, 88, 100), 1),
  };
}

const TIMELINE_STAGES: { stage: string; detail: string }[] = [
  { stage: 'Lot registered', detail: 'Traveller created and components serialised against the build record.' },
  { stage: 'Pre-screen baseline', detail: 'Ambient parametric baseline captured for all channels.' },
  { stage: 'Thermal cycling', detail: 'Profile executed to the configured dwell and ramp specification.' },
  { stage: 'Random vibration', detail: 'Axis sweep completed; accelerometer channels logged at 2 kHz.' },
  { stage: 'Post-screen parametric', detail: 'Final parametric sweep compared against the pre-screen baseline.' },
  { stage: 'AI analysis', detail: 'Degradation forecast and anomaly detection completed for every component.' },
  { stage: 'Engineering review', detail: 'Reliability engineering sign-off on flagged components.' },
];

export function buildLotTimeline(lot: Lot): LotTimelineEntry[] {
  const total = TIMELINE_STAGES.length;
  const completedThrough =
    lot.testStatus === 'completed' ? total : lot.testStatus === 'in-progress' ? 4 : 1;

  return TIMELINE_STAGES.map((entry, index) => {
    const status: LotTimelineEntry['status'] =
      index < completedThrough ? 'completed' : index === completedThrough ? 'active' : 'pending';
    const offsetHours = (total - index) * 9;
    return {
      id: `${lot.id}-timeline-${index}`,
      lotId: lot.id,
      timestamp: iso(new Date(NOW.getTime() - offsetHours * 3600_000)),
      stage: entry.stage,
      detail: entry.detail,
      status,
    };
  });
}

export const lotOptions = mockLots.map((lot) => ({ label: lot.lotNumber, value: lot.id }));
export const productOptions = Array.from(new Set(mockLots.map((lot) => lot.product))).map((product) => ({
  label: product,
  value: product,
}));
export const customerOptions = Array.from(new Set(mockLots.map((lot) => lot.customer))).map((customer) => ({
  label: customer,
  value: customer,
}));
