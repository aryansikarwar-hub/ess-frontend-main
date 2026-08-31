import * as React from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Clock, Eye, EyeOff, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/stores/authStore';
import { mockUsers } from '@/data/mockUsers';
import { ROLE_LABELS } from '@/types/user';
import { env } from '@/config/environment';

const schema = z.object({
  email: z.string().min(1, 'Enter your work email address.').email('That does not look like a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
  rememberMe: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

/**
 * Sign-in.
 *
 * Validation is schema-driven (Zod) and errors are announced through the field
 * wiring rather than a toast, so a screen-reader user learns which field failed
 * and why. The credential check itself is entirely server-side — this component
 * holds no notion of a valid password.
 */
export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((state) => state.login);
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const reason = searchParams.get('reason');
  const from = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const rememberMe = watch('rememberMe');

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    try {
      await login(values.email, values.password, values.rememberMe);
      navigate(from ?? '/dashboard', { replace: true });
    } catch (error) {
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'Sign in failed. Check your credentials and try again.';
      setSubmitError(message);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Access ESS screening data, predictions and risk analysis.
      </p>

      {reason === 'idle' ? (
        <Banner
          icon={Clock}
          title="Signed out for inactivity"
          body={`Sessions end after ${env.sessionIdleMinutes} minutes without activity. Sign in again to continue.`}
        />
      ) : null}
      {reason === 'unauthenticated' ? (
        <Banner
          icon={AlertTriangle}
          title="Your session expired"
          body="The platform could not renew your session. Sign in again to continue where you left off."
        />
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <Field label="Work email" htmlFor="email" required error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@nexgen-aero.com"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="password" required error={errors.password?.message}>
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••••"
            invalid={Boolean(errors.password)}
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="rounded p-1 transition-colors hover:bg-accent hover:text-foreground"
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
              </button>
            }
            {...register('password')}
          />
        </Field>

        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={rememberMe}
              onCheckedChange={(checked) => setValue('rememberMe', checked === true)}
            />
            Keep me signed in
          </label>
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {submitError ? (
          <p
            role="alert"
            className="rounded-md border border-critical/25 bg-critical-soft px-2.5 py-2 text-xs font-medium text-critical"
          >
            {submitError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" loading={isSubmitting} size="lg">
          <LogIn aria-hidden="true" />
          Sign in
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Need an account?{' '}
        <Link to="/signup" className="font-medium text-primary underline-offset-2 hover:underline">
          Request access
        </Link>
      </p>

      {env.useMocks ? <DemoAccounts onSelect={(email) => setValue('email', email)} /> : null}
    </div>
  );
}

function Banner({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Clock;
  title: string;
  body: string;
}) {
  return (
    <div
      role="status"
      className="mt-4 flex gap-2 rounded-md border border-warning/25 bg-warning-soft px-2.5 py-2"
    >
      <Icon className="mt-px size-3.5 shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-warning">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">{body}</p>
      </div>
    </div>
  );
}

/**
 * Demo role switcher — only rendered while the app is running on mock data.
 * It exists so the RBAC behaviour can be reviewed without provisioning five
 * accounts, and disappears the moment a real backend is configured.
 */
function DemoAccounts({ onSelect }: { onSelect: (email: string) => void }) {
  const samples = ['usr-001', 'usr-002', 'usr-003', 'usr-004', 'usr-010']
    .map((id) => mockUsers.find((user) => user.id === id))
    .filter((user): user is (typeof mockUsers)[number] => Boolean(user));

  return (
    <div className="mt-8 rounded-md border border-dashed border-border bg-surface-sunken p-3">
      <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
        Demo mode · any password works
      </p>
      <ul className="mt-2 space-y-1">
        {samples.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => onSelect(user.email)}
              className="flex w-full items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-xs transition-colors hover:bg-accent"
            >
              <span className="min-w-0 truncate font-mono text-2xs">{user.email}</span>
              <span className="shrink-0 text-2xs text-muted-foreground">{ROLE_LABELS[user.role]}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
