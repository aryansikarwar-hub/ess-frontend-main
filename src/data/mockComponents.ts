import type { ComponentType, EssComponent, FailureMode } from '@/types/component';
import { COMPONENT_TYPES, FAILURE_MODES } from '@/types/component';
import type { MeasurementType } from '@/types/measurement';
import { daysAgo, hoursAgo, hoursFromNow, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { healthStatusFromScore, riskLevelFromScore } from '@/utils/riskUtils';
import { mockLots } from './mockLots';

const random = rng(778866);

/** Identifier prefix and dominant measurement channel for each part family. */
interface TypeProfile {
  prefix: string;
  base: number;
  primaryChannel: MeasurementType;
  secondaryChannel: MeasurementType;
  likelyFailureModes: FailureMode[];
}

export const COMPONENT_TYPE_PROFILES: Record<ComponentType, TypeProfile> = {
  'Thermal Sensor': {
    prefix: 'TEMP',
    base: 1000,
    primaryChannel: 'temperature',
    secondaryChannel: 'stress',
    likelyFailureModes: ['Thermal interface degradation', 'Solder joint fatigue'],
  },
  'Vibration Sensor': {
    prefix: 'VIB',
    base: 2000,
    primaryChannel: 'vibration',
    secondaryChannel: 'stress',
    likelyFailureModes: ['Mechanical resonance fracture', 'Bond wire lift-off'],
  },
  'Voltage Regulator': {
    prefix: 'VOLT',
    base: 3000,
    primaryChannel: 'voltage',
    secondaryChannel: 'current',
    likelyFailureModes: ['Dielectric breakdown', 'Capacitor ESR drift'],
  },
  'Pressure Transducer': {
    prefix: 'PRES',
    base: 4000,
    primaryChannel: 'pressure',
    secondaryChannel: 'humidity',
    likelyFailureModes: ['Seal leakage', 'Corrosion / moisture ingress'],
  },
  'Power Amplifier': {
    prefix: 'PWR',
    base: 5000,
    primaryChannel: 'current',
    secondaryChannel: 'temperature',
    likelyFailureModes: ['Solder joint fatigue', 'Dielectric breakdown'],
  },
  'Signal Conditioner': {
    prefix: 'SIG',
    base: 6000,
    primaryChannel: 'voltage',
    secondaryChannel: 'temperature',
    likelyFailureModes: ['Capacitor ESR drift', 'Bond wire lift-off'],
  },
  Accelerometer: {
    prefix: 'ACC',
    base: 7000,
    primaryChannel: 'vibration',
    secondaryChannel: 'stress',
    likelyFailureModes: ['Mechanical resonance fracture', 'Solder joint fatigue'],
  },
  'Humidity Sensor': {
    prefix: 'HUM',
    base: 8000,
    primaryChannel: 'humidity',
    secondaryChannel: 'pressure',
    likelyFailureModes: ['Corrosion / moisture ingress', 'Seal leakage'],
  },
};

const MANUFACTURERS = [
  'Hensoldt Components',
  'TE Connectivity',
  'Vishay Precision',
  'Analog Devices',
  'Murata Aerospace',
  'Sensata Technologies',
  'Amphenol Aerospace',
  'Kyocera Avionics',
] as const;

const counters: Record<string, number> = {};

function nextComponentNumber(prefix: string, base: number): number {
  counters[prefix] = (counters[prefix] ?? base) + 1;
  return counters[prefix] as number;
}

/**
 * Health is drawn around the parent lot's score rather than uniformly — a
 * troubled lot should visibly contain troubled parts, which is what makes the
 * lot → component drill-down feel like real data.
 */
function buildComponent(lotIndex: number, indexInLot: number): EssComponent {
  const lot = mockLots[lotIndex]!;
  const type = COMPONENT_TYPES[indexInLot % COMPONENT_TYPES.length] as ComponentType;
  const profile = COMPONENT_TYPE_PROFILES[type];
  const number = nextComponentNumber(profile.prefix, profile.base);
  const componentId = `COMP-${profile.prefix}-${number}`;

  const health = clamp(roundTo(random.normal(lot.healthScore, 9.5), 1), 18, 99.6);
  const risk = clamp(Math.round(random.normal(lot.riskScore, 12)), 3, 99);
  const level = riskLevelFromScore(risk);
  const status = healthStatusFromScore(health);

  const anomalyScore = roundTo(clamp(risk / 130 + random.float(-0.06, 0.12), 0.01, 0.99), 2);
  const confidence = roundTo(clamp(0.68 + (health / 100) * 0.28 + random.float(-0.05, 0.04), 0.5, 0.98), 2);
  const failureProbability = roundTo(clamp(risk / 118 + random.float(-0.05, 0.08), 0.005, 0.96), 3);

  const atRisk = level === 'high' || level === 'critical';
  const failureHours = atRisk ? random.int(18, 220) : random.int(400, 2600);

  const degradedChannels: MeasurementType[] = atRisk
    ? random.bool(0.45)
      ? [profile.primaryChannel, profile.secondaryChannel]
      : [profile.primaryChannel]
    : [];

  return {
    id: `cmp-${lot.id}-${indexInLot}`,
    componentId,
    type,
    manufacturer: random.pick(MANUFACTURERS),
    partNumber: `${profile.prefix}-${random.int(2000, 9800)}-${random.pick(['A', 'B', 'C', 'D'])}`,
    serialNumber: `SN${random.int(100000, 999999)}`,
    lotId: lot.id,
    lotNumber: lot.lotNumber,
    installationDate: iso(daysAgo(random.int(30, 420))),
    operatingHours: random.int(180, 14200),
    status,
    healthScore: health,
    riskScore: risk,
    riskLevel: level,
    anomalyScore,
    confidence,
    failureProbability,
    predictedFailureAt: atRisk ? iso(hoursFromNow(failureHours)) : null,
    failureWindow: atRisk ? describeWindow(failureHours) : null,
    potentialFailureMode: atRisk
      ? random.pick(profile.likelyFailureModes)
      : random.bool(0.12)
        ? random.pick(FAILURE_MODES)
        : null,
    degradedChannels,
    lastMeasurementAt: iso(hoursAgo(random.int(1, 72))),
    updatedAt: iso(hoursAgo(random.int(1, 30))),
  };
}

function describeWindow(hours: number): string {
  if (hours <= 24) return '0–24 h';
  if (hours <= 48) return '24–48 h';
  if (hours <= 96) return '48–96 h';
  if (hours <= 168) return '96–168 h';
  return '168–336 h';
}

function generateAll(): EssComponent[] {
  const output: EssComponent[] = [];
  mockLots.forEach((lot, lotIndex) => {
    for (let i = 0; i < lot.componentCount; i += 1) {
      output.push(buildComponent(lotIndex, i));
    }
  });
  return output;
}

const generated = generateAll();

/**
 * Four components carry the demo narrative and are referenced by name in
 * insights, alerts and investigations. Their values are pinned so the story
 * stays coherent no matter how the generator above evolves.
 */
const NARRATIVE_OVERRIDES: Record<string, Partial<EssComponent>> = {
  'COMP-TEMP-1024': {
    healthScore: 62.4,
    riskScore: 87,
    riskLevel: 'critical',
    status: 'at-risk',
    anomalyScore: 0.91,
    confidence: 0.93,
    failureProbability: 0.74,
    failureWindow: '24–48 h',
    potentialFailureMode: 'Thermal interface degradation',
    degradedChannels: ['temperature', 'stress'],
    manufacturer: 'Hensoldt Components',
  },
  'COMP-VIB-2048': {
    healthScore: 68.9,
    riskScore: 79,
    riskLevel: 'high',
    status: 'at-risk',
    anomalyScore: 0.84,
    confidence: 0.88,
    failureProbability: 0.61,
    failureWindow: '48–96 h',
    potentialFailureMode: 'Mechanical resonance fracture',
    degradedChannels: ['vibration'],
    manufacturer: 'Sensata Technologies',
  },
  'COMP-VOLT-3021': {
    healthScore: 74.2,
    riskScore: 71,
    riskLevel: 'high',
    status: 'monitoring',
    anomalyScore: 0.77,
    confidence: 0.9,
    failureProbability: 0.52,
    failureWindow: '96–168 h',
    potentialFailureMode: 'Capacitor ESR drift',
    degradedChannels: ['voltage', 'current'],
    manufacturer: 'Analog Devices',
  },
  'COMP-PRES-4012': {
    healthScore: 55.8,
    riskScore: 92,
    riskLevel: 'critical',
    status: 'critical',
    anomalyScore: 0.95,
    confidence: 0.86,
    failureProbability: 0.81,
    failureWindow: '0–24 h',
    potentialFailureMode: 'Seal leakage',
    degradedChannels: ['pressure', 'humidity'],
    manufacturer: 'TE Connectivity',
  },
};

export const mockComponents: EssComponent[] = generated.map((component) => {
  const override = NARRATIVE_OVERRIDES[component.componentId];
  return override ? { ...component, ...override } : component;
});

export const componentById = new Map<string, EssComponent>(
  mockComponents.map((component) => [component.componentId, component]),
);

export function findComponent(identifier: string): EssComponent | undefined {
  return componentById.get(identifier) ?? mockComponents.find((component) => component.id === identifier);
}

export function componentsForLot(lotId: string): EssComponent[] {
  return mockComponents.filter((component) => component.lotId === lotId);
}

/** Highest-risk parts first — the ordering nearly every screen wants. */
export const criticalComponents: EssComponent[] = [...mockComponents]
  .filter((component) => component.riskLevel === 'critical' || component.riskLevel === 'high')
  .sort((a, b) => b.riskScore - a.riskScore);

/** The four narrative components, in the order the demo tells the story. */
export const featuredComponents: EssComponent[] = [
  'COMP-PRES-4012',
  'COMP-TEMP-1024',
  'COMP-VIB-2048',
  'COMP-VOLT-3021',
]
  .map((id) => componentById.get(id))
  .filter((component): component is EssComponent => Boolean(component));

export const componentTypeOptions = COMPONENT_TYPES.map((type) => ({ label: type, value: type }));
export const manufacturerOptions = MANUFACTURERS.map((name) => ({ label: name, value: name }));
