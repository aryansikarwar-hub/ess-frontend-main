import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, TriangleAlert } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { DeltaBadge } from '@/components/common/RiskBadge';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/SkeletonLoader';
import { ErrorState } from '@/components/common/ErrorState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AreaChart } from '@/components/charts/AreaChart';
import { CHART_COLORS } from '@/components/charts/chartTheme';
import { RiskDistribution } from '@/components/risk/RiskDistribution';
import { RiskMatrix } from '@/components/risk/RiskMatrix';
import { RiskHeatmap } from '@/components/risk/RiskHeatmap';
import { AlertCard } from '@/components/risk/AlertCard';
import { useAcknowledgeAlert, useAlerts, useAssignAlert, useRiskOverview } from '@/hooks/useRisk';
import { useAssignees } from '@/hooks/useUsers';
import { useTableState } from '@/hooks/useTableState';
import type { Alert } from '@/types/alert';
import { ALERT_SOURCES, ALERT_STATUSES } from '@/types/alert';
import { SEVERITIES } from '@/types/common';
import { SEVERITY_LABELS } from '@/utils/riskUtils';
import { formatDate } from '@/utils/dateUtils';
import { formatPercent, titleCase } from '@/utils/formatting';

export default function RiskAlerts() {
  const navigate = useNavigate();
  const overview = useRiskOverview();
  const acknowledge = useAcknowledgeAlert();
  const assign = useAssignAlert();
  const assignees = useAssignees();

  const [assignTarget, setAssignTarget] = React.useState<Alert | null>(null);
  const [assignee, setAssignee] = React.useState('');

  const table = useTableState({
    defaultSort: { field: 'createdAt', direction: 'desc' },
    filterKeys: ['severity', 'status', 'source'],
    defaultPageSize: 12,
  });

  const alerts = useAlerts(table.queryParams);
  const rows = alerts.data?.items ?? [];

  const filters: FilterDefinition[] = [
    {
      key: 'severity',
      label: 'Severity',
      options: SEVERITIES.map((severity) => ({ label: SEVERITY_LABELS[severity], value: severity })),
    },
    {
      key: 'status',
      label: 'Status',
      options: ALERT_STATUSES.map((status) => ({ label: titleCase(status), value: status })),
    },
    {
      key: 'source',
      label: 'Source',
      options: ALERT_SOURCES.map((source) => ({ label: titleCase(source), value: source })),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Risk & Alerts"
        subtitle="Population risk posture and the alerts that need an engineering response, ranked by severity and remaining response window."
      />

      {/* Overview */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Average risk score"
          value={overview.data?.averageRiskScore.toFixed(1) ?? '—'}
          icon={ShieldAlert}
          intent="warning"
          trailing={
            overview.data ? <DeltaBadge value={overview.data.averageRiskDelta} higherIsBetter={false} /> : undefined
          }
          context="Across all assessed components"
        />
        <MetricCard
          label="Critical risk"
          value={overview.data?.criticalCount ?? 0}
          icon={TriangleAlert}
          intent="critical"
          context="Components in the critical band"
        />
        <MetricCard
          label="High risk"
          value={overview.data?.highCount ?? 0}
          intent="warning"
          context="Components in the high band"
        />
        <MetricCard
          label="Acknowledged"
          value={formatPercent(overview.data?.acknowledgedRate ?? 0, { fraction: true })}
          intent="neutral"
          context="Share of risk items reviewed by an engineer"
          help="Acknowledgement records that a qualified engineer has read the finding. It does not resolve it."
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <RiskDistribution
          buckets={overview.data?.distribution ?? []}
          isLoading={overview.isLoading}
          error={overview.error}
        />

        <Card>
          <CardHeader>
            <CardTitle>Risk trend</CardTitle>
            <p className="text-xs text-muted-foreground">
              Component counts by risk band over the last 30 days
            </p>
          </CardHeader>
          <CardContent>
            <AreaChart
              data={overview.data?.trend ?? []}
              xKey="date"
              height={228}
              isLoading={overview.isLoading}
              xTickFormatter={(value) => formatDate(String(value), 'd MMM')}
              labelFormatter={(value) => formatDate(String(value), 'EEEE d MMM')}
              series={[
                { key: 'low', label: 'Low', color: CHART_COLORS.healthy, stackId: 'risk' },
                { key: 'medium', label: 'Medium', color: CHART_COLORS.warning, stackId: 'risk' },
                { key: 'high', label: 'High', color: CHART_COLORS.critical, stackId: 'risk' },
                { key: 'critical', label: 'Critical', color: CHART_COLORS.rose, stackId: 'risk' },
              ]}
              description="Component counts by risk band over the last thirty days."
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <RiskMatrix
          cells={overview.data?.matrix}
          isLoading={overview.isLoading}
          onCellSelect={(cell) => navigate(`/components?risk=${cell.level}`)}
        />
        <RiskHeatmap
          cells={overview.data?.heatmap}
          isLoading={overview.isLoading}
          error={overview.error}
          title="Risk Heatmap"
          description="Risk score by lot and stress category."
        />
      </div>

      {/* Alerts */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Critical alerts</h2>
            <p className="text-xs text-muted-foreground">
              Every alert carries the model's forecast and the recommended response window.
            </p>
          </div>
        </div>

        <FilterBar
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search alert, component or lot…"
          filters={filters}
          values={table.filters}
          onFilterChange={table.setFilter}
          onClear={table.clearFilters}
        />

        {alerts.isLoading ? (
          <ListSkeleton rows={4} />
        ) : alerts.isError ? (
          <ErrorState error={alerts.error} onRetry={() => void alerts.refetch()} />
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="pt-4">
              <EmptyState
                icon={ShieldAlert}
                title="No alerts match these filters"
                description="Nothing currently meets the alerting criteria under this selection. Clear the filters to see the full history."
                action={{ label: 'Clear filters', onClick: table.clearFilters }}
              />
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-3 xl:grid-cols-2">
              {rows.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  onAcknowledge={(id) => acknowledge.mutate(id)}
                  isAcknowledging={acknowledge.isPending && acknowledge.variables === alert.alertId}
                  onAssign={() => {
                    setAssignTarget(alert);
                    setAssignee(alert.assignedTo ?? '');
                  }}
                  onCreateReport={(target) =>
                    navigate(`/investigations?alert=${target.alertId}&component=${target.componentId ?? ''}`)
                  }
                />
              ))}
            </div>

            {alerts.data && alerts.data.pagination.totalPages > 1 ? (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => table.setPage(table.page + 1)}
                  disabled={table.page >= alerts.data.pagination.totalPages}
                  className="rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  Load more alerts
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Assignment */}
      <ConfirmDialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => !open && setAssignTarget(null)}
        title="Assign this alert"
        description={
          assignTarget
            ? `${assignTarget.alertId} will be owned by the engineer you select. They receive a notification immediately.`
            : ''
        }
        confirmLabel="Assign"
        loading={assign.isPending}
        onConfirm={() => {
          if (assignTarget && assignee) {
            assign.mutate({ alertId: assignTarget.alertId, assignedTo: assignee });
          }
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="assignee" className="text-xs font-medium">
            Assign to
          </label>
          <Select value={assignee} onValueChange={setAssignee}>
            <SelectTrigger id="assignee">
              <SelectValue placeholder="Select an engineer" />
            </SelectTrigger>
            <SelectContent>
              {(assignees.data ?? []).map((user) => (
                <SelectItem key={user.id} value={user.name}>
                  {user.name} — {user.department}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </ConfirmDialog>
    </div>
  );
}
