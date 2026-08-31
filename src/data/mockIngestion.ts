import type {
  PipelineStage,
  PipelineStageState,
  UploadFormat,
  UploadJob,
  UploadStatus,
  ValidationIssue,
} from '@/types/ingestion';
import { PIPELINE_STAGES } from '@/types/ingestion';
import { hoursAgo, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { mockLots } from './mockLots';
import { mockUsers } from './mockUsers';

const random = rng(240813);

/**
 * Build the six-stage pipeline for a job that has reached `currentStage`.
 * Everything before it is complete, the stage itself is active (or failed) and
 * everything after is pending — which is exactly what the stepper renders.
 */
export function buildPipeline(
  currentStage: PipelineStage,
  failed = false,
  startedHoursAgo = 1,
): PipelineStageState[] {
  const currentIndex = PIPELINE_STAGES.indexOf(currentStage);

  return PIPELINE_STAGES.map((stage, index) => {
    const isPast = index < currentIndex;
    const isCurrent = index === currentIndex;
    const state: PipelineStageState['state'] = isPast
      ? 'completed'
      : isCurrent
        ? failed
          ? 'failed'
          : stage === 'completed'
            ? 'completed'
            : 'active'
        : 'pending';

    const durationMs = isPast || (isCurrent && !failed) ? random.int(900, 42_000) : null;
    const offset = (PIPELINE_STAGES.length - index) * 0.18;

    return {
      stage,
      state,
      progress: state === 'completed' ? 100 : state === 'active' ? random.int(24, 88) : 0,
      startedAt: isPast || isCurrent ? iso(hoursAgo(startedHoursAgo + offset)) : null,
      completedAt: isPast ? iso(hoursAgo(startedHoursAgo + offset - 0.1)) : null,
      detail: stageDetail(stage, state),
      durationMs,
    } satisfies PipelineStageState;
  });
}

function stageDetail(stage: PipelineStage, state: PipelineStageState['state']): string | null {
  if (state === 'pending') return null;
  if (state === 'failed') return 'Stage halted — see the validation report for the failing rows.';

  switch (stage) {
    case 'upload':
      return 'Transfer complete, checksum verified.';
    case 'validation':
      return 'Schema, unit and spec-window checks applied to every row.';
    case 'parsing':
      return 'Records normalised to the platform measurement schema.';
    case 'feature-extraction':
      return 'Rolling statistics, drift rates and spectral features derived per channel.';
    case 'ai-processing':
      return 'Degradation forecast, anomaly detection and risk scoring executed.';
    case 'completed':
      return 'Results published to lots, components and predictions.';
    default:
      return null;
  }
}

interface UploadSeed {
  fileName: string;
  format: UploadFormat;
  sizeBytes: number;
  status: UploadStatus;
  stage: PipelineStage;
  records: number;
  invalid: number;
  hoursAgo: number;
  lotIndex: number | null;
  error?: string;
}

const UPLOAD_SEEDS: UploadSeed[] = [
  { fileName: 'ess_lot_2026_012_thermal_cycle.csv', format: 'csv', sizeBytes: 24_180_432, status: 'processing', stage: 'ai-processing', records: 42_180, invalid: 96, hoursAgo: 0.2, lotIndex: 11 },
  { fileName: 'ess_lot_2026_012_vibration_sweep.xlsx', format: 'xlsx', sizeBytes: 11_942_118, status: 'processing', stage: 'feature-extraction', records: 28_640, invalid: 12, hoursAgo: 0.4, lotIndex: 11 },
  { fileName: 'ess_lot_2026_011_parametric.json', format: 'json', sizeBytes: 6_408_220, status: 'failed', stage: 'validation', records: 15_200, invalid: 1_842, hoursAgo: 3.1, lotIndex: 10, error: 'Voltage column contained non-numeric values on 1,842 rows.' },
  { fileName: 'ess_lot_2026_011_thermal.csv', format: 'csv', sizeBytes: 19_004_912, status: 'completed', stage: 'completed', records: 18_420, invalid: 42, hoursAgo: 11.5, lotIndex: 10 },
  { fileName: 'ess_lot_2026_010_environmental.csv', format: 'csv', sizeBytes: 8_812_004, status: 'completed', stage: 'completed', records: 9_640, invalid: 8, hoursAgo: 26, lotIndex: 9 },
  { fileName: 'ess_lot_2026_009_combined_profile.xlsx', format: 'xlsx', sizeBytes: 31_204_880, status: 'completed', stage: 'completed', records: 51_320, invalid: 214, hoursAgo: 48, lotIndex: 8 },
  { fileName: 'ess_lot_2026_009_baseline.csv', format: 'csv', sizeBytes: 4_120_660, status: 'completed', stage: 'completed', records: 6_080, invalid: 0, hoursAgo: 54, lotIndex: 8 },
  { fileName: 'ess_lot_2026_008_power_dist.json', format: 'json', sizeBytes: 14_882_004, status: 'completed', stage: 'completed', records: 22_440, invalid: 61, hoursAgo: 74, lotIndex: 7 },
  { fileName: 'chamber_ch03_export_week34.csv', format: 'csv', sizeBytes: 2_204_118, status: 'cancelled', stage: 'parsing', records: 3_100, invalid: 0, hoursAgo: 92, lotIndex: null },
  { fileName: 'ess_lot_2026_007_recorder.xlsx', format: 'xlsx', sizeBytes: 17_620_004, status: 'completed', stage: 'completed', records: 26_800, invalid: 118, hoursAgo: 106, lotIndex: 6 },
  { fileName: 'ess_lot_2026_006_avionics.csv', format: 'csv', sizeBytes: 22_408_112, status: 'completed', stage: 'completed', records: 38_920, invalid: 74, hoursAgo: 140, lotIndex: 5 },
  { fileName: 'ess_lot_2026_005_signal_array.csv', format: 'csv', sizeBytes: 27_118_400, status: 'failed', stage: 'parsing', records: 44_120, invalid: 4_402, hoursAgo: 168, lotIndex: 4, error: 'Timestamp column mixed ISO-8601 and epoch formats.' },
];

export const mockUploads: UploadJob[] = UPLOAD_SEEDS.map((seed, index) => {
  const lot = seed.lotIndex !== null ? mockLots[seed.lotIndex] : undefined;
  const failed = seed.status === 'failed';
  const valid = seed.records - seed.invalid;

  return {
    id: `upl-${String(index + 1).padStart(3, '0')}`,
    fileName: seed.fileName,
    fileSizeBytes: seed.sizeBytes,
    format: seed.format,
    status: seed.status,
    uploadProgress: seed.status === 'uploading' ? 62 : 100,
    pipeline: buildPipeline(seed.stage, failed, seed.hoursAgo),
    currentStage: seed.stage,
    recordCount: seed.records,
    validRecords: valid,
    invalidRecords: seed.invalid,
    // Quality is completeness weighted against the rejection rate — the number
    // engineers use to decide whether a lot's results are trustworthy.
    dataQualityScore: roundTo(clamp(100 - (seed.invalid / Math.max(seed.records, 1)) * 100 * 2.4, 34, 99.9), 1),
    lotId: lot?.id ?? null,
    lotNumber: lot?.lotNumber ?? null,
    uploadedBy: random.pick(mockUsers.filter((user) => user.status === 'active')).name,
    startedAt: iso(hoursAgo(seed.hoursAgo)),
    completedAt: seed.status === 'completed' ? iso(hoursAgo(Math.max(0.1, seed.hoursAgo - 0.3))) : null,
    errorMessage: seed.error ?? null,
  } satisfies UploadJob;
});

/* -------------------------------------------------------------------------- */
/* Validation issues                                                          */
/* -------------------------------------------------------------------------- */

interface IssueTemplate {
  column: string;
  rule: string;
  message: string;
  suggestedFix: string;
  severity: ValidationIssue['severity'];
  autoFixable: boolean;
  sample: () => string;
}

const ISSUE_TEMPLATES: IssueTemplate[] = [
  {
    column: 'voltage_v',
    rule: 'type:number',
    message: 'Value is not numeric.',
    suggestedFix: 'Strip the unit suffix and parse as a decimal, or reject the row.',
    severity: 'error',
    autoFixable: true,
    sample: () => `${random.float(3.1, 3.5, 3)}V`,
  },
  {
    column: 'recorded_at',
    rule: 'format:iso8601',
    message: 'Timestamp is an epoch value while the rest of the file uses ISO-8601.',
    suggestedFix: 'Convert from Unix epoch (seconds) to ISO-8601 UTC.',
    severity: 'error',
    autoFixable: true,
    sample: () => String(random.int(1_760_000_000, 1_790_000_000)),
  },
  {
    column: 'temperature_c',
    rule: 'range:-55..125',
    message: 'Reading is outside the physically plausible sensor range.',
    suggestedFix: 'Flag as a sensor dropout and exclude from feature extraction.',
    severity: 'error',
    autoFixable: false,
    sample: () => String(random.int(240, 999)),
  },
  {
    column: 'component_id',
    rule: 'reference:components',
    message: 'Component identifier does not exist in the referenced lot.',
    suggestedFix: 'Verify the traveller mapping, or register the component first.',
    severity: 'error',
    autoFixable: false,
    sample: () => `COMP-TEMP-${random.int(9000, 9999)}`,
  },
  {
    column: 'cycle',
    rule: 'monotonic',
    message: 'Cycle counter decreased relative to the previous row.',
    suggestedFix: 'Re-sort by timestamp before ingestion.',
    severity: 'warning',
    autoFixable: true,
    sample: () => String(random.int(1, 40)),
  },
  {
    column: 'chamber_id',
    rule: 'enum:chambers',
    message: 'Unknown chamber identifier.',
    suggestedFix: 'Map to CH-01…CH-04, or add the chamber to the asset register.',
    severity: 'warning',
    autoFixable: false,
    sample: () => `CH-${random.int(5, 9)}`,
  },
  {
    column: 'vibration_grms',
    rule: 'required',
    message: 'Required field is empty.',
    suggestedFix: 'Backfill from the chamber log, or mark the channel as not captured.',
    severity: 'warning',
    autoFixable: false,
    sample: () => '',
  },
];

export function buildValidationIssues(uploadId: string, count = 24): ValidationIssue[] {
  const local = rng(uploadId.length * 3167 + count);

  return Array.from({ length: count }, (_, index) => {
    const template = ISSUE_TEMPLATES[index % ISSUE_TEMPLATES.length] as IssueTemplate;
    return {
      id: `${uploadId}-issue-${index}`,
      uploadId,
      row: local.int(2, 42_000),
      column: template.column,
      value: template.sample(),
      rule: template.rule,
      message: template.message,
      severity: template.severity,
      suggestedFix: template.suggestedFix,
      autoFixable: template.autoFixable,
    } satisfies ValidationIssue;
  }).sort((a, b) => a.row - b.row);
}

export const mockValidationIssues: ValidationIssue[] = buildValidationIssues('upl-003', 32);

export const ingestionStats = {
  totalUploads: mockUploads.length,
  completed: mockUploads.filter((job) => job.status === 'completed').length,
  processing: mockUploads.filter((job) => job.status === 'processing').length,
  failed: mockUploads.filter((job) => job.status === 'failed').length,
  totalRecords: mockUploads.reduce((sum, job) => sum + job.recordCount, 0),
  averageQuality: roundTo(
    mockUploads.reduce((sum, job) => sum + job.dataQualityScore, 0) / mockUploads.length,
    1,
  ),
};
