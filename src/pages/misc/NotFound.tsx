import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div
        className="flex size-12 items-center justify-center rounded-full border border-border bg-surface-sunken text-muted-foreground"
        aria-hidden="true"
      >
        <Compass className="size-5" />
      </div>

      <p className="mt-4 font-mono text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Error 404
      </p>
      <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        The address may be mistyped, or the lot, component or report it pointed at has been removed from the
        platform. Global search (⌘K) will find it if it still exists.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={() => navigate(-1)} variant="outline">
          <ArrowLeft aria-hidden="true" />
          Go back
        </Button>
        <Button asChild>
          <Link to="/dashboard">
            <Home aria-hidden="true" />
            Overview
          </Link>
        </Button>
      </div>
    </div>
  );
}
