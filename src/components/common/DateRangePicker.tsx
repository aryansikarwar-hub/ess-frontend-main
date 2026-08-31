import * as React from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import type { DateRange } from '@/types/common';
import { DATE_RANGE_PRESETS, formatRange, presetToRange, type DateRangePresetId } from '@/utils/dateUtils';

export interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
  align?: 'start' | 'end';
}

/**
 * Preset-first date range control.
 *
 * Engineers almost always want "last 7 days" or "last 30 days"; a calendar grid
 * makes those two clicks into six. Custom dates are still available, using
 * native date inputs — they are keyboard accessible, localised by the browser
 * and cost nothing in bundle size.
 */
export function DateRangePicker({ value, onChange, className, align = 'end' }: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState({ from: value.from.slice(0, 10), to: value.to.slice(0, 10) });

  React.useEffect(() => {
    setDraft({ from: value.from.slice(0, 10), to: value.to.slice(0, 10) });
  }, [value.from, value.to]);

  const applyPreset = (preset: DateRangePresetId) => {
    onChange(presetToRange(preset));
    setOpen(false);
  };

  const applyCustom = () => {
    if (!draft.from || !draft.to) return;
    const from = new Date(`${draft.from}T00:00:00.000Z`);
    const to = new Date(`${draft.to}T23:59:59.999Z`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return;
    onChange({ from: from.toISOString(), to: to.toISOString() });
    setOpen(false);
  };

  const invalid = Boolean(draft.from && draft.to && draft.from > draft.to);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={cn('gap-1.5 font-normal', className)}>
          <CalendarDays aria-hidden="true" />
          <span className="tabular-nums">{formatRange(value)}</span>
          <ChevronDown aria-hidden="true" className="opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align={align} className="w-72 p-0">
        <div className="p-1">
          {DATE_RANGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="flex w-full items-center rounded-sm px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <Separator />

        <div className="space-y-2.5 p-3">
          <span className="label-meta">Custom range</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="range-from">From</Label>
              <Input
                id="range-from"
                type="date"
                value={draft.from}
                max={draft.to || undefined}
                onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))}
                className="h-8"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="range-to">To</Label>
              <Input
                id="range-to"
                type="date"
                value={draft.to}
                min={draft.from || undefined}
                onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))}
                className="h-8"
              />
            </div>
          </div>
          {invalid ? (
            <p role="alert" className="text-xs font-medium text-critical">
              The start date must come before the end date.
            </p>
          ) : null}
          <Button size="sm" className="w-full" onClick={applyCustom} disabled={invalid || !draft.from || !draft.to}>
            Apply range
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
