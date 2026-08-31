import type { EssComponent, FeatureContribution, DegradationPoint } from '@/types/component';
import type {
  AiRecommendation,
  Explainability,
  HorizonPrediction,
  ModelReference,
  Prediction,
  PredictionSeriesPoint,
  RecommendationPriority,
  RootCauseAnalysis,
} from '@/types/prediction';
import { PREDICTION_HORIZONS } from '@/types/prediction';
import { hoursAgo, hoursFromNow, iso, NOW } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { riskLevelFromScore } from '@/utils/riskUtils';
import { componentById, criticalComponents, featuredComponents, mockComponents } from './mockComponents';

const random = rng(551133);

export const FORECAST_MODEL: ModelReference = {
  id: 'mdl-degradation',
  name: 'ESS-Degradation-LSTM',
  version: 'v4.2.1',
  algorithm: 'Bidirectional LSTM + quantile regression head',
  trainedAt: iso(hoursAgo(21 * 24)),
};

export const RISK_MODEL: ModelReference = {
  id: 'mdl-risk',
  name: 'ESS-Risk-GBM',
  version: 'v2.8.0',
  algorithm: 'Gradient-boosted trees with SHAP attribution',
  trainedAt: iso(hoursAgo(9 * 24)),
};

/**
 * Feature names are the ones a reliability engineer would recognise from the
 * test traveller, not raw column names — explainability that needs a glossary
 * is explainability nobody reads.
 */
const FEATURE_LIBRARY: { feature: string; channel: FeatureContribution['channel'] }[] = [
  { feature: 'Temperature Drift', channel: 'temperature' },
  { feature: 'Voltage Instability', channel: 'voltage' },
  { feature: 'Vibration Increase', channel: 'vibration' },
  { feature: 'Historical Anomaly Frequency', channel: null },
  { feature: 'Operating Hours', channel: null },
  { feature: 'Pressure Decay Rate', channel: 'pressure' },
  { feature: 'Thermal Stress Accumulation', channel: 'stress' },
  { feature: 'Manufacturing Batch Variance', channel: null },
];

const FEATURE_VALUE_TEXT: Record<string, string> = {
  'Temperature Drift': '+4.8 °C / 24 h',
  'Voltage Instability': '±0.086 V',
  'Vibration Increase': '+1.32 g RMS',
  'Historical Anomaly Frequency': '7 in 30 d',
  'Operating Hours': '11,420 h',
  'Pressure Decay Rate': '−2.1 kPa / cycle',
  'Thermal Stress Accumulation': '182 MPa',
  'Manufacturing Batch Variance': '1.8σ',
};

/**
 * Build a normalised contribution set. Weights are drawn from the component's
 * degraded channels first so the explanation actually matches the data the
 * charts show — an explanation that contradicts the chart destroys trust in
 * every other number on the page.
 */
export function buildFeatureImportance(component: EssComponent): FeatureContribution[] {
  const local = rng(component.riskScore * 7919 + component.componentId.length * 131);

  const prioritised = [...FEATURE_LIBRARY].sort((a, b) => {
    const aMatch = a.channel && component.degradedChannels.includes(a.channel) ? 1 : 0;
    const bMatch = b.channel && component.degradedChannels.includes(b.channel) ? 1 : 0;
    return bMatch - aMatch;
  });

  const selected = prioritised.slice(0, 6);
  const rawWeights = selected.map((_, index) => Math.max(0.04, 0.34 - index * 0.052 + local.float(-0.02, 0.02)));
  const total = rawWeights.reduce((acc, value) => acc + value, 0);

  return selected
    .map((entry, index) => {
      const contribution = roundTo((rawWeights[index] as number) / total, 3);
      return {
        feature: entry.feature,
        contribution,
        impact: roundTo(contribution * (local.bool(0.82) ? 1 : -1) * 100, 1),
        value: FEATURE_VALUE_TEXT[entry.feature] ?? '—',
        channel: entry.channel,
      } satisfies FeatureContribution;
    })
    .sort((a, b) => b.contribution - a.contribution);
}

/** Health decays along a mild exponential; the band widens with the horizon. */
export function buildHorizons(component: EssComponent): HorizonPrediction[] {
  const decayRate = (100 - component.healthScore) / 900 + component.riskScore / 5200;

  return PREDICTION_HORIZONS.map((hours) => {
    const decayed = component.healthScore * Math.exp(-decayRate * (hours / 24));
    const healthScore = roundTo(clamp(decayed, 4, 100), 0);
    const failureProbability = roundTo(clamp(1 - healthScore / 100 + component.riskScore / 400, 0.01, 0.97), 2);
    // Confidence falls with horizon length — stating otherwise would be a lie.
    const confidence = roundTo(clamp(component.confidence - (hours / 168) * 0.19, 0.4, 0.98), 2);

    return {
      horizonHours: hours,
      healthScore,
      failureProbability,
      confidence,
      riskLevel: riskLevelFromScore(clamp(Math.round(100 - healthScore + component.riskScore * 0.25), 0, 100)),
    } satisfies HorizonPrediction;
  });
}

/**
 * Observed history joins the forecast at `offsetHours = 0`. That point carries
 * BOTH values so Recharts draws a continuous line instead of a visible gap.
 */
export function buildPredictionSeries(component: EssComponent): PredictionSeriesPoint[] {
  const local = rng(component.componentId.length * 977 + component.riskScore);
  const historyHours = 168;
  const historyPoints = 28;
  const forecastPoints = 20;
  const output: PredictionSeriesPoint[] = [];

  const decayRate = (100 - component.healthScore) / 900 + component.riskScore / 5200;

  for (let i = 0; i < historyPoints; i += 1) {
    const progress = i / (historyPoints - 1);
    const offsetHours = -historyHours + progress * historyHours;
    const trendStart = clamp(component.healthScore + (100 - component.healthScore) * 0.42, 0, 100);
    const observed = roundTo(
      clamp(trendStart + (component.healthScore - trendStart) * progress + local.normal(0, 0.9), 3, 100),
      1,
    );

    output.push({
      timestamp: iso(new Date(NOW.getTime() + offsetHours * 3600_000)),
      offsetHours: Math.round(offsetHours),
      observed,
      predicted: i === historyPoints - 1 ? observed : null,
      confidenceLower: i === historyPoints - 1 ? observed : null,
      confidenceUpper: i === historyPoints - 1 ? observed : null,
    });
  }

  for (let i = 1; i <= forecastPoints; i += 1) {
    const offsetHours = (i / forecastPoints) * 168;
    const predicted = roundTo(clamp(component.healthScore * Math.exp(-decayRate * (offsetHours / 24)), 3, 100), 1);
    // Band widens with the square root of the horizon — the standard shape for
    // accumulating forecast uncertainty.
    const width = roundTo(1.6 + Math.sqrt(offsetHours) * 0.72 * (1.25 - component.confidence), 1);

    output.push({
      timestamp: iso(hoursFromNow(offsetHours)),
      offsetHours: Math.round(offsetHours),
      observed: null,
      predicted,
      confidenceLower: roundTo(clamp(predicted - width, 0, 100), 1),
      confidenceUpper: roundTo(clamp(predicted + width, 0, 100), 1),
    });
  }

  return output;
}

export function buildDegradation(component: EssComponent): DegradationPoint[] {
  return buildPredictionSeries(component).map((point) => ({
    timestamp: point.timestamp,
    observed: point.observed,
    predicted: point.predicted,
    confidenceLower: point.confidenceLower,
    confidenceUpper: point.confidenceUpper,
    failureThreshold: 40,
  }));
}

export function buildAnomalyScoreSeries(
  component: EssComponent,
): { timestamp: string; score: number; threshold: number }[] {
  const local = rng(component.componentId.length * 313 + 77);
  return Array.from({ length: 40 }, (_, index) => {
    const progress = index / 39;
    const base = component.anomalyScore * (0.42 + progress * 0.62);
    return {
      timestamp: iso(hoursAgo(168 - progress * 168)),
      score: roundTo(clamp(base + local.normal(0, 0.045), 0, 1), 3),
      threshold: 0.62,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Recommendations                                                            */
/* -------------------------------------------------------------------------- */

interface RecommendationTemplate {
  finding: (component: EssComponent) => string;
  action: (component: EssComponent) => string;
  rationale: (component: EssComponent) => string;
  priority: RecommendationPriority;
  windowHours: number;
}

const TEMPLATES: Record<string, RecommendationTemplate> = {
  temperature: {
    finding: (c) => `Abnormal temperature drift detected on ${c.componentId}.`,
    action: () => 'Inspect the thermal interface material and repeat the ESS thermal cycle within 24 hours.',
    rationale: (c) =>
      `Junction temperature has climbed ${'4.8'} °C across the last 24 hours against a stable chamber set point, and thermal stress accumulation is now the dominant risk driver for this part. The pattern matches ${c.potentialFailureMode?.toLowerCase() ?? 'interface degradation'} observed in three earlier lots.`,
    priority: 'immediate',
    windowHours: 24,
  },
  vibration: {
    finding: (c) => `Resonant vibration amplitude rising on ${c.componentId}.`,
    action: () => 'Re-run the axis sweep with accelerometer verification and inspect the mounting torque.',
    rationale: () =>
      'RMS amplitude has increased 1.32 g over five cycles with the peak migrating toward the 640 Hz structural mode. Continued screening at this level risks bond wire fatigue before the profile completes.',
    priority: 'high',
    windowHours: 48,
  },
  voltage: {
    finding: (c) => `Voltage regulation instability on ${c.componentId}.`,
    action: () => 'Capture a parametric sweep at temperature extremes and review the output capacitor ESR.',
    rationale: () =>
      'Output ripple has widened to ±0.086 V, roughly triple the pre-screen baseline, with the deviation correlating to chamber ramp rate rather than load. ESR drift is the most probable cause.',
    priority: 'high',
    windowHours: 72,
  },
  pressure: {
    finding: (c) => `Pressure decay exceeding the seal integrity limit on ${c.componentId}.`,
    action: () => 'Quarantine the unit, perform a helium leak test and hold the lot pending results.',
    rationale: () =>
      'Sealed cavity pressure is falling 2.1 kPa per cycle against a 0.4 kPa limit, and humidity inside the enclosure has risen in step. This is a containment failure, not a sensor artefact.',
    priority: 'immediate',
    windowHours: 12,
  },
};

function templateFor(component: EssComponent): RecommendationTemplate {
  const channel = component.degradedChannels[0];
  if (channel && TEMPLATES[channel]) return TEMPLATES[channel] as RecommendationTemplate;
  return TEMPLATES.temperature as RecommendationTemplate;
}

export function buildRecommendation(component: EssComponent): AiRecommendation {
  const template = templateFor(component);
  const horizons = buildHorizons(component);
  const at168 = horizons[horizons.length - 1];

  return {
    id: `rec-${component.componentId}`,
    finding: template.finding(component),
    recommendedAction: template.action(component),
    priority: component.riskLevel === 'critical' ? 'immediate' : template.priority,
    confidence: component.confidence,
    rationale: template.rationale(component),
    supportingEvidence: [
      {
        label: 'Risk score',
        detail: `${component.riskScore} / 100 — ${component.riskLevel} band`,
        value: String(component.riskScore),
        href: `/components/${component.componentId}`,
      },
      {
        label: 'Forecast health at 168 h',
        detail: `Falls from ${component.healthScore.toFixed(0)}% to ${at168?.healthScore ?? 0}% without intervention`,
        value: `${at168?.healthScore ?? 0}%`,
      },
      {
        label: 'Anomaly score',
        detail: `${component.anomalyScore.toFixed(2)} against a 0.62 detection threshold`,
        value: component.anomalyScore.toFixed(2),
        href: `/anomalies?component=${component.componentId}`,
      },
      {
        label: 'Lot context',
        detail: `${component.lotNumber} — ${component.type} population`,
        href: `/lots/${component.lotId}`,
      },
    ],
    actionWindowHours: template.windowHours,
    targetType: 'component',
    targetId: component.componentId,
    generatedAt: iso(hoursAgo(random.int(1, 8))),
  };
}

export function buildExplainability(component: EssComponent): Explainability {
  return {
    targetId: component.componentId,
    question: `Why is ${component.componentId} ${component.riskLevel} risk?`,
    score: component.riskScore,
    scoreLabel: 'Risk Score',
    modelConfidence: component.confidence,
    factors: buildFeatureImportance(component),
    narrative: `The risk score is driven primarily by ${component.degradedChannels[0] ?? 'thermal'} channel behaviour. Contributions below are SHAP values from ${RISK_MODEL.name} ${RISK_MODEL.version}, normalised to sum to the total score. Features with a negative impact are currently reducing risk.`,
    model: RISK_MODEL,
  };
}

const ROOT_CAUSE_LIBRARY: Record<string, { cause: string; description: string; measurements: { label: string; observed: string; expected: string }[] }[]> = {
  temperature: [
    {
      cause: 'Temperature drift',
      description: 'Progressive rise in junction temperature at a constant chamber set point, consistent with degrading thermal conductance.',
      measurements: [
        { label: 'Junction temperature', observed: '118.4 °C', expected: '≤ 105 °C' },
        { label: 'ΔT across interface', observed: '21.6 °C', expected: '≤ 12 °C' },
      ],
    },
    {
      cause: 'Voltage instability',
      description: 'Supply ripple widening under thermal load, adding self-heating to the failure mechanism.',
      measurements: [{ label: 'Output ripple', observed: '±0.086 V', expected: '±0.030 V' }],
    },
    {
      cause: 'Vibration increase',
      description: 'Secondary contribution from mechanical loading during the combined profile.',
      measurements: [{ label: 'RMS amplitude', observed: '5.94 g', expected: '≤ 4.20 g' }],
    },
  ],
};

export function buildRootCause(component: EssComponent): RootCauseAnalysis {
  const entries = ROOT_CAUSE_LIBRARY.temperature ?? [];
  const weights = [0.62, 0.21, 0.11];

  const causes = entries.map((entry, index) => ({
    cause: entry.cause,
    probability: weights[index] ?? 0.05,
    description: entry.description,
    supportingMeasurements: entry.measurements,
  }));

  causes.push({
    cause: 'Other',
    probability: roundTo(1 - causes.reduce((acc, c) => acc + c.probability, 0), 2),
    description: 'Residual probability distributed across low-signal contributors including batch variance and handling damage.',
    supportingMeasurements: [],
  });

  return {
    targetId: component.componentId,
    targetType: 'component',
    summary: `${FORECAST_MODEL.name} attributes the degradation of ${component.componentId} primarily to thermal interface breakdown, with supply instability as a compounding factor. Confidence is ${(component.confidence * 100).toFixed(0)}%.`,
    causes,
    modelConfidence: component.confidence,
    generatedAt: iso(hoursAgo(2)),
  };
}

export function buildPrediction(component: EssComponent): Prediction {
  return {
    id: `prd-${component.componentId}`,
    componentId: component.componentId,
    componentType: component.type,
    lotId: component.lotId,
    lotNumber: component.lotNumber,
    currentHealth: component.healthScore,
    horizons: buildHorizons(component),
    overallConfidence: component.confidence,
    riskLevel: component.riskLevel,
    potentialFailureMode: component.potentialFailureMode,
    model: FORECAST_MODEL,
    generatedAt: iso(hoursAgo(random.int(1, 6))),
    series: buildPredictionSeries(component),
    drivers: buildFeatureImportance(component),
    recommendation: component.riskLevel === 'high' || component.riskLevel === 'critical' ? buildRecommendation(component) : null,
  };
}

/** Predictions are produced for every monitored component, worst first. */
export const mockPredictions: Prediction[] = [
  ...featuredComponents,
  ...criticalComponents.filter((component) => !featuredComponents.includes(component)).slice(0, 56),
  ...mockComponents.filter((component) => component.riskLevel === 'medium').slice(0, 40),
  ...mockComponents.filter((component) => component.riskLevel === 'low').slice(0, 24),
].map(buildPrediction);

export const predictionByComponentId = new Map<string, Prediction>(
  mockPredictions.map((prediction) => [prediction.componentId, prediction]),
);

export function findPrediction(componentId: string): Prediction | undefined {
  const existing = predictionByComponentId.get(componentId);
  if (existing) return existing;
  const component = componentById.get(componentId);
  return component ? buildPrediction(component) : undefined;
}

/** The AI insight feed on the dashboard — highest priority, freshest first. */
export const mockRecommendations: AiRecommendation[] = featuredComponents
  .map(buildRecommendation)
  .sort((a, b) => {
    const order: Record<RecommendationPriority, number> = { immediate: 0, high: 1, medium: 2, low: 3 };
    return order[a.priority] - order[b.priority];
  });
