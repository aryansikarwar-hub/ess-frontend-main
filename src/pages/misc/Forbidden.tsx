import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/authStore';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/types/user';

export default function Forbidden() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div
        className="flex size-12 items-center justify-center rounded-full border border-critical/25 bg-critical-soft text-critical"
        aria-hidden="true"
      >
        <ShieldOff className="size-5" />
      </div>

      <p className="mt-4 font-mono text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Error 403
      </p>
      <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">You do not have access to this page</h1>

      {user ? (
        <div className="mt-3 max-w-md space-y-2">
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            Signed in as {user.name}
            <Badge variant="secondary" size="sm">
              {ROLE_LABELS[user.role]}
            </Badge>
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">{ROLE_DESCRIPTIONS[user.role]}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            If your work requires this area, ask a platform administrator to review your role assignment.
          </p>
        </div>
      ) : null}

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
