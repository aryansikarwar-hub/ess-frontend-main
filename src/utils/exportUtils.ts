/**
 * Client-side export helpers.
 *
 * Real PDF/XLSX generation belongs on the server — `reportService.download()`
 * hits the gateway for those. What lives here is the "export what is on screen"
 * path: the rows the user has actually filtered and sorted, written out without
 * a round trip.
 */

export interface ExportColumn<T> {
  key: string;
  header: string;
  /** Value used for the file. Defaults to `row[key]` stringified. */
  accessor?: (row: T) => string | number | null | undefined;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  // Guard against CSV injection when the file is opened in a spreadsheet.
  const sanitised = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(sanitised) ? `"${sanitised.replace(/"/g, '""')}"` : sanitised;
}

export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: ExportColumn<T>[]): string {
  const header = columns.map((column) => escapeCsvCell(column.header)).join(',');
  const body = rows.map((row) =>
    columns
      .map((column) => escapeCsvCell(column.accessor ? column.accessor(row) : row[column.key]))
      .join(','),
  );
  // BOM keeps Excel from mangling °C and other non-ASCII units.
  return `﻿${[header, ...body].join('\r\n')}`;
}

export function toJson<T>(rows: T[]): string {
  return JSON.stringify(rows, null, 2);
}

export function downloadBlob(content: BlobPart, fileName: string, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Revoke on the next tick — Safari cancels the download if it happens sooner.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function exportCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: ExportColumn<T>[],
  fileName: string,
): void {
  downloadBlob(toCsv(rows, columns), ensureExtension(fileName, 'csv'), 'text/csv;charset=utf-8');
}

export function exportJson<T>(rows: T[], fileName: string): void {
  downloadBlob(toJson(rows), ensureExtension(fileName, 'json'), 'application/json');
}

function ensureExtension(fileName: string, extension: string): string {
  return fileName.endsWith(`.${extension}`) ? fileName : `${fileName}.${extension}`;
}

/** `lots-export-2026-08-30`. Stable, sortable, safe on every filesystem. */
export function timestampedFileName(prefix: string): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `${prefix}-${stamp}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
