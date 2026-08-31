import { format, formatDistanceToNowStrict, isValid, parseISO, subDays, subHours } from 'date-fns';
import type { DateRange, ISODateString } from '@/types/common';

/**
 * The whole app pins "now" to a single instant taken at module load. Mock data
 * generated relative to a moving clock produces charts whose last point drifts
 * between renders; freezing it keeps every fixture internally consistent.
 */
export const NOW = new Date();

export function toDate(value: ISODateString | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : parseISO(value);
  return isValid(date) ? date : null;
}

export function formatDate(value: ISODateString | Date | null | undefined, pattern = 'dd MMM yyyy'): string {
  const date = toDate(value);
  return date ? format(date, pattern) : '—';
}

export function formatDateTime(value: ISODateString | Date | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, 'dd MMM yyyy, HH:mm') : '—';
}

export function formatTime(value: ISODateString | Date | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, 'HH:mm:ss') : '—';
}

/** "4h ago", "3d ago". Returns an em dash rather than "Invalid Date". */
export function formatRelative(value: ISODateString | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return `${formatDistanceToNowStrict(date)} ago`;
}

/** "in 6h" / "4h overdue" — used by SLA countdowns on alerts and cases. */
export function formatDeadline(value: ISODateString | Date | null | undefined): {
  label: string;
  overdue: boolean;
} {
  const date = toDate(value);
  if (!date) return { label: '—', overdue: false };
  const overdue = date.getTime() < NOW.getTime();
  const distance = formatDistanceToNowStrict(date);
  return { label: overdue ? `${distance} overdue` : `in ${distance}`, overdue };
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  if (minutes < 60) return `${minutes}m ${rest}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return '—';
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  return days < 10 ? `${days.toFixed(1)} d` : `${Math.round(days)} d`;
}

export function iso(date: Date): ISODateString {
  return date.toISOString();
}

export function daysAgo(days: number, from: Date = NOW): Date {
  return subDays(from, days);
}

export function hoursAgo(hours: number, from: Date = NOW): Date {
  return subHours(from, hours);
}

export function hoursFromNow(hours: number, from: Date = NOW): Date {
  return new Date(from.getTime() + hours * 3600_000);
}

export const DATE_RANGE_PRESETS = [
  { id: '24h', label: 'Last 24 hours', days: 1 },
  { id: '7d', label: 'Last 7 days', days: 7 },
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '90d', label: 'Last 90 days', days: 90 },
  { id: '180d', label: 'Last 6 months', days: 180 },
] as const;

export type DateRangePresetId = (typeof DATE_RANGE_PRESETS)[number]['id'];

export function presetToRange(preset: DateRangePresetId): DateRange {
  const found = DATE_RANGE_PRESETS.find((p) => p.id === preset) ?? DATE_RANGE_PRESETS[2];
  return { from: iso(daysAgo(found.days)), to: iso(NOW) };
}

export function formatRange(range: DateRange): string {
  return `${formatDate(range.from)} – ${formatDate(range.to)}`;
}

/** Inclusive membership test used by the in-memory filter layer. */
export function isWithinRange(value: ISODateString, range: Partial<DateRange>): boolean {
  const date = toDate(value);
  if (!date) return false;
  if (range.from) {
    const from = toDate(range.from);
    if (from && date.getTime() < from.getTime()) return false;
  }
  if (range.to) {
    const to = toDate(range.to);
    if (to && date.getTime() > to.getTime()) return false;
  }
  return true;
}
