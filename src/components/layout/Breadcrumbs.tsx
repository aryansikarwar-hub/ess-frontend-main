import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BREADCRUMB_LABELS } from '@/config/navigation';
import { truncateMiddle } from '@/utils/formatting';

export interface Crumb {
  label: string;
  to?: string;
}

/**
 * Route-derived breadcrumbs.
 *
 * Segments are resolved through a label map, falling back to the raw segment —
 * which is what you want for identifiers, since `COMP-TEMP-1024` is already the
 * clearest possible label for itself.
 */
function crumbsFromPath(pathname: string): Crumb[] {
  const segments = pathname.split('/').filter(Boolean);

  return segments.map((segment, index) => {
    const to = `/${segments.slice(0, index + 1).join('/')}`;
    const label = BREADCRUMB_LABELS[segment] ?? decodeURIComponent(segment);
    const isLast = index === segments.length - 1;
    return { label: truncateMiddle(label, 28), to: isLast ? undefined : to };
  });
}

export function Breadcrumbs({ override, className }: { override?: Crumb[]; className?: string }) {
  const location = useLocation();
  const crumbs = override ?? crumbsFromPath(location.pathname);

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn('min-w-0', className)}>
      <ol className="flex items-center gap-1 text-xs">
        <li className="shrink-0">
          <Link
            to="/dashboard"
            className="flex items-center rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Home className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Overview</span>
          </Link>
        </li>

        {crumbs.map((crumb, index) => (
          <Fragment key={`${crumb.label}-${index}`}>
            <li aria-hidden="true" className="shrink-0 text-muted-foreground/50">
              <ChevronRight className="size-3.5" />
            </li>
            <li className="min-w-0">
              {crumb.to ? (
                <Link
                  to={crumb.to}
                  className="truncate rounded text-muted-foreground transition-colors hover:text-foreground"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="truncate font-medium text-foreground" aria-current="page">
                  {crumb.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
