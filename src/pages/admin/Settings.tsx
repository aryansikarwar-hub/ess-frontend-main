import * as React from 'react';
import {
  Bell,
  Database,
  Palette,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Field, Label } from '@/components/ui/label';
import { SwitchField } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { AuditTrail } from '@/components/audit/AuditTrail';
import { useSettings, useUpdateSettings, useAuditTrail } from '@/hooks/useSystemHealth';
import { useUiStore, type Density, type ThemeMode } from '@/stores/uiStore';
import type { PlatformSettings } from '@/types/system';
import { RISK_TOKENS } from '@/utils/riskUtils';

/**
 * Platform settings.
 *
 * Each section saves independently. A single monolithic Save across seven
 * sections means a typo in Security blocks a threshold change — and encourages
 * people to leave the page without saving anything at all.
 */
export default function Settings() {
  const settings = useSettings();
  const update = useUpdateSettings();
  const audit = useAuditTrail({ pageSize: 6 });

  if (settings.isLoading) return <PageSkeleton />;
  if (settings.isError || !settings.data) {
    return <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />;
  }

  const data = settings.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings"
        subtitle="Platform configuration. Changes to thresholds and AI behaviour affect every user immediately and are recorded in the audit trail."
      />

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">
            <SettingsIcon aria-hidden="true" />
            General
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell aria-hidden="true" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="thresholds">
            <Sliders aria-hidden="true" />
            Risk Thresholds
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Sparkles aria-hidden="true" />
            AI Settings
          </TabsTrigger>
          <TabsTrigger value="data">
            <Database aria-hidden="true" />
            Data
          </TabsTrigger>
          <TabsTrigger value="security">
            <ShieldCheck aria-hidden="true" />
            Security
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette aria-hidden="true" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-4">
          <GeneralSection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="notifications" className="mt-4">
          <NotificationSection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="thresholds" className="mt-4">
          <ThresholdSection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="ai" className="mt-4">
          <AiSection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="data" className="mt-4">
          <DataSection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="security" className="mt-4">
          <SecuritySection data={data} onSave={update.mutateAsync} isPending={update.isPending} />
        </TabsContent>
        <TabsContent value="appearance" className="mt-4">
          <AppearanceSection />
        </TabsContent>
      </Tabs>

      <AuditTrail
        entries={audit.data?.items}
        isLoading={audit.isLoading}
        title="Recent configuration changes"
        description="Who changed what, when, and what the value was before."
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

type SaveFn = (input: {
  section: keyof PlatformSettings;
  values: Record<string, unknown>;
}) => Promise<PlatformSettings>;

interface SectionProps {
  data: PlatformSettings;
  onSave: SaveFn;
  isPending: boolean;
}

/**
 * `SaveFn` accepts a loosely-typed `Record<string, unknown>` bag, but each
 * section's form state is a concrete, strongly-typed interface (no index
 * signature). TypeScript won't structurally assign one to the other, so this
 * helper makes the (safe, intentional) cast explicit in one place instead of
 * repeating `as unknown as Record<string, unknown>` at every call site.
 */
function toRecord<T extends object>(value: T): Record<string, unknown> {
  return value as unknown as Record<string, unknown>;
}

function SectionShell({
  title,
  description,
  onSave,
  isPending,
  dirty,
  children,
}: {
  title: string;
  description: string;
  onSave: () => void;
  isPending: boolean;
  dirty: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle as="h2">{title}</CardTitle>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
        <Button size="sm" onClick={onSave} loading={isPending} disabled={!dirty}>
          <Save aria-hidden="true" />
          Save
        </Button>
      </CardHeader>
      <CardContent className="max-w-3xl space-y-4">{children}</CardContent>
    </Card>
  );
}

function GeneralSection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.general);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.general);

  return (
    <SectionShell
      title="General"
      description="Organisation identity and regional formatting applied across every screen and generated report."
      onSave={() => void onSave({ section: 'general', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty}
    >
      <Field label="Organisation name" htmlFor="org-name">
        <Input
          id="org-name"
          value={form.organisationName}
          onChange={(event) => setForm({ ...form, organisationName: event.target.value })}
        />
      </Field>

      <Field label="Default programme" htmlFor="default-programme">
        <Input
          id="default-programme"
          value={form.defaultProgramme}
          onChange={(event) => setForm({ ...form, defaultProgramme: event.target.value })}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="timezone">Timezone</Label>
          <Select value={form.timezone} onValueChange={(value) => setForm({ ...form, timezone: value })}>
            <SelectTrigger id="timezone">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['Europe/London', 'Europe/Berlin', 'America/New_York', 'Asia/Kolkata', 'UTC'].map((zone) => (
                <SelectItem key={zone} value={zone}>
                  {zone}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="units">Units</Label>
          <Select
            value={form.units}
            onValueChange={(value) => setForm({ ...form, units: value as 'metric' | 'imperial' })}
          >
            <SelectTrigger id="units">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="metric">Metric (°C, kPa, g RMS)</SelectItem>
              <SelectItem value="imperial">Imperial (°F, psi, g RMS)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </SectionShell>
  );
}

function NotificationSection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.notifications);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.notifications);

  return (
    <SectionShell
      title="Notifications"
      description="What the platform tells you about, and when it stays quiet. Critical alerts always reach you in-app regardless of quiet hours."
      onSave={() => void onSave({ section: 'notifications', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty}
    >
      <div className="space-y-1 divide-y divide-border">
        <SwitchField
          id="critical-email"
          label="Email me about critical findings"
          description="Sent immediately, bypassing the digest."
          checked={form.criticalEmail}
          onCheckedChange={(checked) => setForm({ ...form, criticalEmail: checked })}
        />
        <SwitchField
          id="critical-inapp"
          label="In-app critical alerts"
          description="Cannot be disabled while you hold a role with acknowledgement rights."
          checked={form.criticalInApp}
          onCheckedChange={(checked) => setForm({ ...form, criticalInApp: checked })}
          disabled
        />
        <SwitchField
          id="warning-inapp"
          label="In-app warnings"
          checked={form.warningInApp}
          onCheckedChange={(checked) => setForm({ ...form, warningInApp: checked })}
        />
        <SwitchField
          id="anomaly-digest"
          label="Anomaly digest"
          description="A single summary of new detections rather than one notification each."
          checked={form.anomalyDigest}
          onCheckedChange={(checked) => setForm({ ...form, anomalyDigest: checked })}
        />
      </div>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="digest">Email digest</Label>
          <Select
            value={form.emailDigest}
            onValueChange={(value) => setForm({ ...form, emailDigest: value as typeof form.emailDigest })}
          >
            <SelectTrigger id="digest">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="off">Off</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Field label="Quiet hours start" htmlFor="quiet-start">
          <Input
            id="quiet-start"
            type="time"
            value={form.quietHoursStart}
            onChange={(event) => setForm({ ...form, quietHoursStart: event.target.value })}
          />
        </Field>

        <Field label="Quiet hours end" htmlFor="quiet-end">
          <Input
            id="quiet-end"
            type="time"
            value={form.quietHoursEnd}
            onChange={(event) => setForm({ ...form, quietHoursEnd: event.target.value })}
          />
        </Field>
      </div>
    </SectionShell>
  );
}

function ThresholdSection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.riskThresholds);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.riskThresholds);

  const bands = [
    { level: 'low' as const, label: 'Low', from: 0, to: form.lowMax },
    { level: 'medium' as const, label: 'Medium', from: form.lowMax + 1, to: form.mediumMax },
    { level: 'high' as const, label: 'High', from: form.mediumMax + 1, to: form.highMax },
    { level: 'critical' as const, label: 'Critical', from: form.highMax + 1, to: 100 },
  ];

  const invalid = form.lowMax >= form.mediumMax || form.mediumMax >= form.highMax || form.highMax >= 100;

  return (
    <SectionShell
      title="Risk Thresholds"
      description="The boundaries that turn a score into a band. Lowering a boundary immediately reclassifies existing components — it does not only apply to new assessments."
      onSave={() => void onSave({ section: 'riskThresholds', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty && !invalid}
    >
      {/* Live preview of the banding */}
      <div>
        <p className="label-meta mb-2">Current banding</p>
        <div className="flex h-7 w-full overflow-hidden rounded-md" role="img" aria-label="Risk band boundaries">
          {bands.map((band) => (
            <div
              key={band.level}
              className="flex items-center justify-center text-[0.625rem] font-semibold text-white"
              style={{
                width: `${Math.max(0, band.to - band.from + 1)}%`,
                backgroundColor: RISK_TOKENS[band.level].chart,
              }}
            >
              {band.to - band.from > 8 ? band.label : ''}
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-2xs tabular-nums text-muted-foreground">
          <span>0</span>
          <span>{form.lowMax}</span>
          <span>{form.mediumMax}</span>
          <span>{form.highMax}</span>
          <span>100</span>
        </div>
      </div>

      {invalid ? (
        <p role="alert" className="rounded-md border border-critical/25 bg-critical-soft px-2.5 py-2 text-xs font-medium text-critical">
          Each boundary must be higher than the one before it, and below 100.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="low-max"
          label="Low band upper bound"
          value={form.lowMax}
          onChange={(value) => setForm({ ...form, lowMax: value })}
        />
        <NumberField
          id="medium-max"
          label="Medium band upper bound"
          value={form.mediumMax}
          onChange={(value) => setForm({ ...form, mediumMax: value })}
        />
        <NumberField
          id="high-max"
          label="High band upper bound"
          value={form.highMax}
          onChange={(value) => setForm({ ...form, highMax: value })}
        />
      </div>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          id="critical-alert"
          label="Raise a critical alert at"
          description="Risk score at which an alert is generated automatically."
          value={form.criticalAlertScore}
          onChange={(value) => setForm({ ...form, criticalAlertScore: value })}
        />
        <NumberField
          id="anomaly-threshold"
          label="Anomaly detection threshold"
          description="Detector score above which a reading is flagged. Lower catches more, at the cost of false positives."
          value={form.anomalyScoreThreshold}
          step={0.01}
          max={1}
          onChange={(value) => setForm({ ...form, anomalyScoreThreshold: value })}
        />
        <NumberField
          id="health-warning"
          label="Health warning below"
          value={form.healthWarningBelow}
          onChange={(value) => setForm({ ...form, healthWarningBelow: value })}
        />
        <NumberField
          id="health-critical"
          label="Health critical below"
          value={form.healthCriticalBelow}
          onChange={(value) => setForm({ ...form, healthCriticalBelow: value })}
        />
      </div>
    </SectionShell>
  );
}

function AiSection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.ai);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.ai);

  return (
    <SectionShell
      title="AI Settings"
      description="Which models serve production, how confident they must be before surfacing a finding, and how drift is handled."
      onSave={() => void onSave({ section: 'ai', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prediction model" htmlFor="prediction-model">
          <Input id="prediction-model" value={form.predictionModel} readOnly className="ident-sm" />
        </Field>
        <Field label="Anomaly model" htmlFor="anomaly-model">
          <Input id="anomaly-model" value={form.anomalyModel} readOnly className="ident-sm" />
        </Field>
      </div>
      <p className="-mt-2 text-2xs text-muted-foreground">
        Model versions are promoted from the Model Registry, not edited here, so a promotion always carries an
        audit record.
      </p>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="min-confidence"
          label="Minimum confidence"
          description="Findings below this are computed but not surfaced."
          value={form.minimumConfidence}
          step={0.05}
          max={1}
          onChange={(value) => setForm({ ...form, minimumConfidence: value })}
        />
        <NumberField
          id="horizon"
          label="Prediction horizon (hours)"
          value={form.predictionHorizonHours}
          max={720}
          onChange={(value) => setForm({ ...form, predictionHorizonHours: value })}
        />
        <NumberField
          id="drift-threshold"
          label="Drift alert threshold (PSI)"
          value={form.driftAlertThreshold}
          step={0.01}
          max={1}
          onChange={(value) => setForm({ ...form, driftAlertThreshold: value })}
        />
      </div>

      <Separator />

      <div className="space-y-1 divide-y divide-border">
        <SwitchField
          id="auto-recommend"
          label="Generate recommendations automatically"
          description="Produce a recommended action alongside every high-risk finding."
          checked={form.autoGenerateRecommendations}
          onCheckedChange={(checked) => setForm({ ...form, autoGenerateRecommendations: checked })}
        />

        <div className="flex items-start justify-between gap-6 py-2.5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium leading-tight">Require human approval</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              The platform never executes a recommended action. An engineer decides, and the decision is
              recorded. This cannot be disabled.
            </p>
          </div>
          <Badge variant="healthy" size="sm" className="mt-0.5 shrink-0">
            <ShieldCheck aria-hidden="true" />
            Enforced
          </Badge>
        </div>
      </div>
    </SectionShell>
  );
}

function DataSection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.data);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.data);

  return (
    <SectionShell
      title="Data Settings"
      description="Retention, upload limits and how the ingestion pipeline handles imperfect files."
      onSave={() => void onSave({ section: 'data', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="retention"
          label="Retention (days)"
          description="Raw measurements older than this are archived."
          value={form.retentionDays}
          max={3650}
          onChange={(value) => setForm({ ...form, retentionDays: value })}
        />
        <NumberField
          id="max-upload"
          label="Max upload size (MB)"
          value={form.maxUploadSizeMb}
          max={4096}
          onChange={(value) => setForm({ ...form, maxUploadSizeMb: value })}
        />
        <NumberField
          id="min-quality"
          label="Reject below quality score"
          value={form.rejectBelowQualityScore}
          onChange={(value) => setForm({ ...form, rejectBelowQualityScore: value })}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="duplicates">Duplicate handling</Label>
        <Select
          value={form.duplicateStrategy}
          onValueChange={(value) =>
            setForm({ ...form, duplicateStrategy: value as typeof form.duplicateStrategy })
          }
        >
          <SelectTrigger id="duplicates">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="reject">Reject the upload</SelectItem>
            <SelectItem value="overwrite">Overwrite the existing record</SelectItem>
            <SelectItem value="version">Keep both as versions</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Versioning preserves the original reading, which matters when a lot is re-screened after rework.
        </p>
      </div>

      <SwitchField
        id="auto-validate"
        label="Validate on upload"
        description="Run schema, unit and specification checks before parsing. Disabling this is not recommended."
        checked={form.autoValidate}
        onCheckedChange={(checked) => setForm({ ...form, autoValidate: checked })}
      />

      <div>
        <p className="label-meta mb-1.5">Accepted formats</p>
        <div className="flex flex-wrap gap-1.5">
          {form.allowedFormats.map((format) => (
            <Badge key={format} variant="secondary" size="lg">
              .{format}
            </Badge>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function SecuritySection({ data, onSave, isPending }: SectionProps) {
  const [form, setForm] = React.useState(data.security);
  const dirty = JSON.stringify(form) !== JSON.stringify(data.security);

  return (
    <SectionShell
      title="Security"
      description="Session, authentication and audit retention policy. These settings are enforced server-side; the UI reflects them rather than implementing them."
      onSave={() => void onSave({ section: 'security', values: toRecord(form) })}
      isPending={isPending}
      dirty={dirty}
    >
      <SwitchField
        id="enforce-mfa"
        label="Enforce multi-factor authentication"
        description="Applies to every role with write access. Existing sessions are unaffected until they expire."
        checked={form.enforceMfa}
        onCheckedChange={(checked) => setForm({ ...form, enforceMfa: checked })}
      />

      <Separator />

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="idle-timeout"
          label="Idle timeout (minutes)"
          value={form.sessionIdleMinutes}
          max={480}
          onChange={(value) => setForm({ ...form, sessionIdleMinutes: value })}
        />
        <NumberField
          id="password-rotation"
          label="Password rotation (days)"
          value={form.passwordRotationDays}
          max={365}
          onChange={(value) => setForm({ ...form, passwordRotationDays: value })}
        />
        <NumberField
          id="audit-retention"
          label="Audit retention (days)"
          description="Regulatory minimum is 2555 days (7 years)."
          value={form.auditRetentionDays}
          max={5000}
          onChange={(value) => setForm({ ...form, auditRetentionDays: value })}
        />
      </div>

      <div>
        <p className="label-meta mb-1.5">Allowed IP ranges</p>
        <div className="flex flex-wrap gap-1.5">
          {form.allowedIpRanges.map((range) => (
            <Badge key={range} variant="outline" size="lg" className="font-mono">
              {range}
            </Badge>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Requests from outside these ranges are refused at the gateway before they reach the application.
        </p>
      </div>
    </SectionShell>
  );
}

/**
 * Appearance is a per-user preference held in local state rather than platform
 * configuration, so it saves instantly and has no Save button.
 */
function AppearanceSection() {
  const mode = useUiStore((state) => state.theme.mode);
  const setTheme = useUiStore((state) => state.setTheme);
  const density = useUiStore((state) => state.density);
  const setDensity = useUiStore((state) => state.setDensity);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  const themes: { value: ThemeMode; label: string; description: string }[] = [
    { value: 'light', label: 'Light', description: 'For bright test-floor lighting.' },
    { value: 'dark', label: 'Dark', description: 'For control rooms and long shifts.' },
    { value: 'system', label: 'System', description: 'Follow the operating system setting.' },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Appearance</CardTitle>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Personal preferences. These apply to your account on this device and save immediately.
        </p>
      </CardHeader>

      <CardContent className="max-w-3xl space-y-4">
        <div>
          <p className="label-meta mb-2">Theme</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {themes.map((theme) => (
              <button
                key={theme.value}
                type="button"
                onClick={() => setTheme(theme.value)}
                aria-pressed={mode === theme.value}
                className={cn(
                  'rounded-md border p-3 text-left transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  mode === theme.value
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:bg-accent',
                )}
              >
                <span className="block text-xs font-semibold">{theme.label}</span>
                <span className="mt-0.5 block text-2xs leading-relaxed text-muted-foreground">
                  {theme.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div className="space-y-1.5">
          <Label htmlFor="density">Table density</Label>
          <Select value={density} onValueChange={(value) => setDensity(value as Density)}>
            <SelectTrigger id="density" className="max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="compact">Compact — more rows per screen</SelectItem>
              <SelectItem value="comfortable">Comfortable — more breathing room</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <SwitchField
          id="sidebar-collapsed"
          label="Start with the sidebar collapsed"
          description="Useful on 1280px displays where horizontal space is tight."
          checked={collapsed}
          onCheckedChange={setCollapsed}
        />
      </CardContent>
    </Card>
  );
}

function NumberField({
  id,
  label,
  description,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 100,
}: {
  id: string;
  label: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <Field label={label} htmlFor={id} description={description}>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </Field>
  );
}