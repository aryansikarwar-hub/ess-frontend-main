import * as React from 'react';
import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { SearchInput } from './SearchInput';

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterDefinition {
  /** Must match the field name the service filters on. */
  key: string;
  label: string;
  options: FilterOption[];
  /** Single-select filters close the popover on choose. */
  multiple?: boolean;
}

export interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterDefinition[];
  values: Record<string, string[]>;
  onFilterChange: (key: string, values: string[]) => void;
  onClear: () => void;
  /** Right-aligned slot — export menu, date range, view toggles. */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * The filter row shared by every list screen.
 *
 * Active filters are echoed as removable chips beneath the controls. Without
 * that, a user who navigates back to a table has no idea why it is showing
 * eleven rows instead of nine hundred — the single most common support call on
 * data-heavy tools.
 */
export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters = [],
  values,
  onFilterChange,
  onClear,
  actions,
  className,
}: FilterBarProps) {
  const activeCount = Object.values(values).reduce((total, list) => total + list.length, 0);
  const hasSearch = Boolean(search && search.length > 0);

  const chips = filters.flatMap((filter) =>
    (values[filter.key] ?? []).map((value) => ({
      filterKey: filter.key,
      filterLabel: filter.label,
      value,
      label: filter.options.find((option) => option.value === value)?.label ?? value,
    })),
  );

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {onSearchChange ? (
          <SearchInput
            value={search ?? ''}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
            className="sm:max-w-xs"
          />
        ) : null}

        <div className="flex flex-1 flex-wrap items-center gap-2">
          {filters.map((filter) => (
            <FilterPopover
              key={filter.key}
              definition={filter}
              selected={values[filter.key] ?? []}
              onChange={(next) => onFilterChange(filter.key, next)}
            />
          ))}

          {activeCount > 0 || hasSearch ? (
            <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground">
              <X aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </div>

        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="label-meta">Filtered by</span>
          {chips.map((chip) => (
            <button
              key={`${chip.filterKey}-${chip.value}`}
              type="button"
              onClick={() =>
                onFilterChange(
                  chip.filterKey,
                  (values[chip.filterKey] ?? []).filter((entry) => entry !== chip.value),
                )
              }
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded border border-border bg-muted px-1.5',
                'text-2xs font-medium text-foreground transition-colors hover:bg-accent',
              )}
            >
              <span className="text-muted-foreground">{chip.filterLabel}:</span>
              {chip.label}
              <X className="size-3 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Remove filter</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FilterPopover({
  definition,
  selected,
  onChange,
}: {
  definition: FilterDefinition;
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const multiple = definition.multiple ?? true;

  const toggle = (value: string) => {
    if (!multiple) {
      onChange(selected.includes(value) ? [] : [value]);
      setOpen(false);
      return;
    }
    onChange(
      selected.includes(value) ? selected.filter((entry) => entry !== value) : [...selected, value],
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('gap-1.5', selected.length > 0 && 'border-primary/40 bg-primary-soft text-primary')}
        >
          <SlidersHorizontal aria-hidden="true" />
          {definition.label}
          {selected.length > 0 ? (
            <Badge variant="default" size="sm" className="ml-0.5">
              {selected.length}
            </Badge>
          ) : null}
          <ChevronDown aria-hidden="true" className="opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-56 p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="label-meta">{definition.label}</span>
          {selected.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-2xs font-semibold text-primary hover:underline"
            >
              Reset
            </button>
          ) : null}
        </div>
        <Separator />
        <div role="group" aria-label={definition.label} className="max-h-64 overflow-y-auto p-1">
          {definition.options.length === 0 ? (
            <p className="px-2 py-3 text-xs text-muted-foreground">No options available.</p>
          ) : (
            definition.options.map((option) => {
              const checked = selected.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggle(option.value)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm',
                    'transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none',
                  )}
                >
                  {multiple ? (
                    <Checkbox checked={checked} tabIndex={-1} aria-hidden="true" className="pointer-events-none" />
                  ) : (
                    <Check
                      className={cn('size-3.5 shrink-0 text-primary', !checked && 'invisible')}
                      aria-hidden="true"
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.count !== undefined ? (
                    <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">{option.count}</span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
