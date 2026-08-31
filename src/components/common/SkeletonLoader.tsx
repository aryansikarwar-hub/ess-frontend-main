import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/**
 * Skeletons shaped like the content they replace.
 *
 * Each variant mirrors the real component's box model, so the page does not
 * reflow when data arrives.
 */

export function TableSkeleton({ rows = 8, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="w-full" aria-hidden="true">
      <div className="flex h-9 items-center gap-3 border-b border-border bg-surface-sunken px-3">
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={index} className={cn('h-2.5', index === 0 ? 'w-28' : 'w-16')} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex h-10 items-center gap-3 border-b border-border px-3">
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <Skeleton
              key={columnIndex}
              className={cn('h-3', columnIndex === 0 ? 'w-32' : columnIndex === columns - 1 ? 'w-12' : 'w-20')}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 260, className }: { height?: number; className?: string }) {
  // Bar heights are fixed, not random, so the skeleton does not flicker into a
  // different shape on every re-render.
  const heights = [42, 66, 54, 78, 60, 88, 71, 95, 62, 80, 58, 74];

  return (
    <div className={cn('flex flex-col justify-end gap-2 px-1', className)} style={{ height }} aria-hidden="true">
      <div className="flex flex-1 items-end gap-2">
        {heights.map((value, index) => (
          <Skeleton key={index} className="flex-1 rounded-sm" style={{ height: `${value}%` }} />
        ))}
      </div>
      <div className="flex justify-between">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-2 w-8" />
        ))}
      </div>
    </div>
  );
}

export function KpiSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-3 p-4">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-7 w-20" />
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-6 w-16 rounded" />
        </div>
      </CardContent>
    </Card>
  );
}

export function KpiGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {Array.from({ length: count }).map((_, index) => (
        <KpiSkeleton key={index} />
      ))}
    </div>
  );
}

export function CardSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <Card className={className} aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-2.5 w-56" />
      </CardHeader>
      <CardContent className="space-y-2">
        {Array.from({ length: lines }).map((_, index) => (
          <Skeleton key={index} className={cn('h-3', index === lines - 1 ? 'w-2/3' : 'w-full')} />
        ))}
      </CardContent>
    </Card>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 py-3">
          <Skeleton className="size-8 shrink-0 rounded" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-2.5 w-full" />
          </div>
          <Skeleton className="h-5 w-14 shrink-0 rounded" />
        </div>
      ))}
    </div>
  );
}

/** Page-level skeleton: header + KPI row + two chart panels. */
export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading page content</span>
      <div className="space-y-2">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-3 w-96" />
      </div>
      <KpiGridSkeleton />
      <div className="grid gap-3 lg:grid-cols-2">
        <CardSkeleton lines={6} />
        <CardSkeleton lines={6} />
      </div>
    </div>
  );
}
