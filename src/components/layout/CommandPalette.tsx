import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CornerDownLeft, Loader2, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useSearch } from '@/hooks/useSearch';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { allNavItems } from '@/config/navigation';
import { SEARCH_ENTITY_LABELS, type SearchEntity, type SearchResult } from '@/types/search';
import { RISK_TOKENS } from '@/utils/riskUtils';
import { Activity, Cpu, Database, FileBarChart2, FlaskConical, ShieldAlert } from 'lucide-react';

const ENTITY_ICONS: Record<SearchEntity, LucideIcon> = {
  lot: Database,
  component: Cpu,
  test: FlaskConical,
  alert: ShieldAlert,
  report: FileBarChart2,
  anomaly: Activity,
};

interface PaletteRow {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
  meta?: string;
  accentClass?: string;
}

/**
 * Command palette — global search plus navigation, on ⌘K / Ctrl+K.
 *
 * With no query it lists the pages the current role can reach, which makes the
 * shortcut useful from the first keystroke instead of only after typing. Arrow
 * keys move a virtual cursor; the active row is scrolled into view and exposed
 * through `aria-activedescendant`, so the pattern works with a screen reader
 * rather than merely looking like it does.
 */
export function CommandPalette() {
  const open = useUiStore((state) => state.commandPaletteOpen);
  const setOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const can = useAuthStore((state) => state.can);
  const navigate = useNavigate();

  const [query, setQuery] = React.useState('');
  const [cursor, setCursor] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  const { data, isFetching } = useSearch(query);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  React.useEffect(() => {
    if (!open) {
      setQuery('');
      setCursor(0);
    }
  }, [open]);

  const rows: PaletteRow[] = React.useMemo(() => {
    if (query.trim().length < 2) {
      return allNavItems
        .filter((item) => can(item.permission))
        .map((item) => ({
          id: item.id,
          group: 'Navigate',
          title: item.label,
          subtitle: item.description,
          href: item.to,
          icon: item.icon,
        }));
    }

    const results: SearchResult[] = data?.results ?? [];
    return results.map((result) => ({
      id: `${result.entity}-${result.id}`,
      group: SEARCH_ENTITY_LABELS[result.entity],
      title: result.title,
      subtitle: result.subtitle,
      href: result.href,
      icon: ENTITY_ICONS[result.entity],
      meta: result.meta,
      accentClass: result.riskLevel ? RISK_TOKENS[result.riskLevel].text : undefined,
    }));
  }, [query, data, can]);

  React.useEffect(() => setCursor(0), [rows.length]);

  const go = React.useCallback(
    (href: string) => {
      setOpen(false);
      navigate(href);
    },
    [navigate, setOpen],
  );

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCursor((current) => (current + 1) % Math.max(rows.length, 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCursor((current) => (current - 1 + rows.length) % Math.max(rows.length, 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const row = rows[cursor];
      if (row) go(row.href);
    }
  };

  React.useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  // Group headings are rendered inline; tracking the last group avoids a second
  // pass over the rows.
  let lastGroup = '';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        size="lg"
        hideClose
        className="top-[12%] max-h-[70vh] translate-y-0 p-0"
        onKeyDown={onKeyDown}
      >
        <DialogTitle className="sr-only">Search the platform</DialogTitle>

        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lots, components, anomalies, alerts, reports…"
            aria-label="Search the platform"
            aria-controls="command-palette-results"
            aria-activedescendant={rows[cursor] ? `palette-${rows[cursor].id}` : undefined}
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
          {isFetching ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : null}
        </div>

        <ul
          ref={listRef}
          id="command-palette-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[52vh] overflow-y-auto p-1.5"
        >
          {rows.length === 0 ? (
            <li className="px-3 py-8 text-center text-xs text-muted-foreground">
              {query.trim().length < 2
                ? 'Type at least two characters to search.'
                : `No matches for “${query}”. Try a lot number, component ID or model name.`}
            </li>
          ) : (
            rows.map((row, index) => {
              const showHeading = row.group !== lastGroup;
              lastGroup = row.group;
              const Icon = row.icon;
              const active = index === cursor;

              return (
                <React.Fragment key={row.id}>
                  {showHeading ? (
                    <li className="label-meta px-2 pb-1 pt-2 first:pt-0.5" role="presentation">
                      {row.group}
                    </li>
                  ) : null}
                  <li
                    id={`palette-${row.id}`}
                    role="option"
                    aria-selected={active}
                    data-active={active}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => go(row.href)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 transition-colors',
                      active && 'bg-accent',
                    )}
                  >
                    <Icon
                      className={cn('size-4 shrink-0 text-muted-foreground', row.accentClass)}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{row.title}</span>
                      <span className="block truncate text-2xs text-muted-foreground">{row.subtitle}</span>
                    </span>
                    {row.meta ? (
                      <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">{row.meta}</span>
                    ) : null}
                    {active ? (
                      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    ) : null}
                  </li>
                </React.Fragment>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-border px-3.5 py-2 text-2xs text-muted-foreground">
          <span className="flex items-center gap-2.5">
            <Shortcut keys="↑↓" label="Navigate" />
            <Shortcut icon={CornerDownLeft} label="Open" />
            <Shortcut keys="Esc" label="Close" />
          </span>
          {data ? <span className="tabular-nums">{data.results.length} results · {data.tookMs} ms</span> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Shortcut({ keys, icon: Icon, label }: { keys?: string; icon?: LucideIcon; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <kbd className="flex h-4 min-w-4 items-center justify-center rounded border border-border bg-muted px-1 font-sans text-[0.625rem] font-medium">
        {Icon ? <Icon className="size-2.5" /> : keys}
      </kbd>
      {label}
    </span>
  );
}
