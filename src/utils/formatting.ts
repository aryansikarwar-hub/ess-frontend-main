import type { MeasurementType } from '@/types/measurement';
import { MEASUREMENT_CATALOG } from '@/types/measurement';

const integerFormatter = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

/** 12,480 */
export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return integerFormatter.format(value);
}

/** 12.4k / 1.2M — used only where horizontal space is genuinely constrained. */
export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (Math.abs(value) < 1000) return String(Math.round(value));
  return new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function formatDecimal(value: number | null | undefined, precision = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(precision);
}

/**
 * `fraction` says whether the input is 0–1 (0.93) or already 0–100 (93).
 * Getting this wrong is the single most common source of "9300%" bugs, so the
 * call site is forced to be explicit.
 */
export function formatPercent(
  value: number | null | undefined,
  options: { fraction?: boolean; precision?: number } = {},
): string {
  const { fraction = false, precision = 0 } = options;
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const scaled = fraction ? value * 100 : value;
  return `${scaled.toFixed(precision)}%`;
}

/** +2.4% / −1.1% — always signed, because the sign is the information. */
export function formatSignedPercent(value: number | null | undefined, precision = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(precision)}%`;
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return String(Math.round(value));
}

export function formatMeasurement(value: number | null | undefined, type: MeasurementType): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const descriptor = MEASUREMENT_CATALOG[type];
  return `${value.toFixed(descriptor.precision)} ${descriptor.unit}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return '—';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export function formatLatency(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
}

/** "Isolation Forest" → "IF" for badges that must fit a table cell. */
export function initials(input: string): string {
  return input
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function titleCase(input: string): string {
  return input
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/** Shorten an identifier for breadcrumbs without losing its discriminator. */
export function truncateMiddle(value: string, max = 24): string {
  if (value.length <= max) return value;
  const head = Math.ceil((max - 1) / 2);
  const tail = Math.floor((max - 1) / 2);
  return `${value.slice(0, head)}…${value.slice(value.length - tail)}`;
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}
