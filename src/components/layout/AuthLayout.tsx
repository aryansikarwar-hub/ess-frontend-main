import { Outlet } from 'react-router-dom';
import { Activity, Cpu, ShieldCheck, TrendingUp } from 'lucide-react';
import { env } from '@/config/environment';

/**
 * Split layout for the unauthenticated routes.
 *
 * The right panel is deliberately not a stock photograph. It states what the
 * platform does in the language of the people who use it, which is the only
 * useful thing a sign-in screen can say while someone types a password.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="size-5">
                <path
                  d="M3 16.5 L8 16.5 L11 8 L14.5 19 L17.5 13 L21 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight tracking-tight">ESS</p>
              <p className="text-2xs leading-tight text-muted-foreground">Predictive Intelligence</p>
            </div>
          </div>

          <Outlet />

          <p className="mt-10 text-2xs text-muted-foreground">
            v{env.appVersion} · {env.appEnv} · Nexgen Aerospace, Environmental Test Division
          </p>
        </div>
      </div>

      {/* Context panel */}
      <div className="relative hidden overflow-hidden bg-sidebar lg:block">
        <div className="grid-field absolute inset-0 opacity-[0.09]" aria-hidden="true" />
        <div
          className="absolute -right-24 -top-24 size-[28rem] rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex h-full flex-col justify-center px-12 xl:px-16">
          <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-primary">
            Environmental Stress Screening
          </p>
          <h2 className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-sidebar-foreground">
            Find the failure before the field does.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-sidebar-muted">
            Continuous degradation forecasting, multi-model anomaly detection and explainable risk scoring
            across every lot on the floor — with the evidence an engineer needs to act on it.
          </p>

          <dl className="mt-10 grid max-w-lg grid-cols-2 gap-x-8 gap-y-6">
            <Highlight
              icon={TrendingUp}
              value="168 h"
              label="Degradation forecast horizon with calibrated confidence bands"
            />
            <Highlight
              icon={Activity}
              value="3 models"
              label="Isolation forest, local outlier factor and autoencoder detection"
            />
            <Highlight
              icon={ShieldCheck}
              value="SHAP"
              label="Every risk score traceable to its contributing measurements"
            />
            <Highlight
              icon={Cpu}
              value="Per-part"
              label="Component-level health, not lot averages that hide the outlier"
            />
          </dl>
        </div>
      </div>
    </div>
  );
}

function Highlight({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Activity;
  value: string;
  label: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-lg font-semibold tracking-tight text-sidebar-foreground">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        {value}
      </dt>
      <dd className="mt-1 text-xs leading-relaxed text-sidebar-muted">{label}</dd>
    </div>
  );
}
