import * as React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name. Required — a magnifier icon is not a label. */
  label?: string;
  className?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

/**
 * Search field with a clear affordance.
 *
 * Debouncing lives in `useTableState` / `useDebounce`, not here — the input
 * itself stays fully controlled so typing never feels laggy.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onChange, placeholder = 'Search…', label = 'Search', className, autoFocus, disabled }, ref) => {
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    return (
      <div className={cn('relative w-full', className)}>
        <Input
          ref={inputRef}
          type="search"
          role="searchbox"
          aria-label={label}
          value={value}
          disabled={disabled}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && value) {
              event.stopPropagation();
              onChange('');
            }
          }}
          icon={<Search />}
          // The native search clear button is inconsistent across browsers and
          // cannot be styled; this one is predictable and keyboard reachable.
          className="[&::-webkit-search-cancel-button]:appearance-none"
          trailing={
            value ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  inputRef.current?.focus();
                }}
                className="rounded p-1 transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
                <span className="sr-only">Clear search</span>
              </button>
            ) : undefined
          }
        />
      </div>
    );
  },
);
SearchInput.displayName = 'SearchInput';
