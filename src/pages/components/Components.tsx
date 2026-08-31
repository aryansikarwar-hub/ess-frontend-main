import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { ExportMenu } from '@/components/common/ExportMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { HealthScore } from '@/components/common/HealthScore';
import { Tooltip } from '@/components/ui/tooltip';
import { useComponents } from '@/hooks/useComponents';
import { useTableState } from '@/hooks/useTableState';
import type { EssComponent } from '@/types/component';
import { COMPONENT_TYPES } from '@/types/component';
import { HEALTH_STATUSES, RISK_LEVELS } from '@/types/common';
import { HEALTH_STATUS_LABELS, RISK_LEVEL_LABELS } from '@/utils/riskUtils';
import { mockComponents } from '@/data/mockComponents';
import { mockLots } from '@/data/mockLots';
import { formatPercent } from '@/utils/formatting';
import { formatRelative } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';

const FILTER_KEYS = ['type', 'lotNumber', 'status', 'riskLevel'];

export default function Components() {
  const navigate = useNavigate();
  const table = useTableState({
    defaultSort: { field: 'riskScore', direction: 'desc' },
    filterKeys: [...FILTER_KEYS, 'risk'],
    defaultPageSize: 50,
  });

  // `?risk=high,critical` deep links from the dashboard and risk pages map onto
  // the canonical `riskLevel` filter the service understands.
  const params = {
    ...table.queryParams,
    filters: {
      ...table.filters,
      riskLevel: table.filters.riskLevel ?? table.filters.risk,
      risk: undefined,
    },
  };

  const { data, isLoading, isFetching, error, refetch } = useComponents(params);

  const filters: FilterDefinition[] = [
    {
      key: 'type',
      label: 'Type',
      options: COMPONENT_TYPES.map((type) => ({
        label: type,
        value: type,
        count: mockComponents.filter((component) => component.type === type).length,
      })),
    },
    {
      key: 'lotNumber',
      label: 'Lot',
      options: mockLots.map((lot) => ({ label: lot.lotNumber, value: lot.lotNumber })),
    },
    {
      key: 'status',
      label: 'Health',
      options: HEALTH_STATUSES.map((status) => ({
        label: HEALTH_STATUS_LABELS[status],
        value: status,
        count: mockComponents.filter((component) => component.status === status).length,
      })),
    },
    {
      key: 'riskLevel',
      label: 'Risk',
      options: RISK_LEVELS.map((level) => ({
        label: RISK_LEVEL_LABELS[level],
        value: level,
        count: mockComponents.filter((component) => component.riskLevel === level).length,
      })),
    },
  ];

  const columns: DataTableColumn<EssComponent>[] = [
    {
      id: 'componentId',
      header: 'Component ID',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-40',
      cell: (component) => <span className="ident-sm font-semibold">{component.componentId}</span>,
    },
    {
      id: 'type',
      header: 'Type',
      sortable: true,
      cell: (component) => (
        <div className="min-w-0">
          <p className="truncate text-xs">{component.type}</p>
          <p className="truncate text-2xs text-muted-foreground">{component.manufacturer}</p>
        </div>
      ),
    },
    {
      id: 'lotNumber',
      header: 'Lot',
      sortable: true,
      width: 'w-32',
      cell: (component) => <span className="ident-sm">{component.lotNumber}</span>,
    },
    {
      id: 'healthScore',
      header: 'Health',
      sortable: true,
      width: 'w-40',
      cell: (component) => <HealthScore value={component.healthScore} variant="bar" />,
    },
    {
      id: 'riskScore',
      header: 'Risk',
      sortable: true,
      width: 'w-32',
      cell: (component) => <RiskBadge level={component.riskLevel} score={component.riskScore} showScore />,
    },
    {
      id: 'anomalyScore',
      header: 'Anomaly',
      sortable: true,
      numeric: true,
      width: 'w-24',
      cell: (component) => (
        <Tooltip content={`Detector score against a 0.62 threshold.`}>
          <span
            className={cn(
              'font-semibold tabular-nums',
              component.anomalyScore >= 0.62 ? 'text-critical' : 'text-muted-foreground',
            )}
          >
            {component.anomalyScore.toFixed(2)}
          </span>
        </Tooltip>
      ),
    },
    {
      id: 'failureProbability',
      header: 'Predicted Failure',
      sortable: true,
      width: 'w-40',
      cell: (component) =>
        component.failureWindow ? (
          <span className="flex flex-col">
            <span className="text-xs font-medium text-critical">{component.failureWindow}</span>
            <span className="text-2xs text-muted-foreground tabular-nums">
              {formatPercent(component.failureProbability, { fraction: true })} probability
            </span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Outside horizon</span>
        ),
    },
    {
      id: 'potentialFailureMode',
      header: 'Failure Mode',
      hiddenByDefault: true,
      cell: (component) => (
        <span className="text-xs">{component.potentialFailureMode ?? '—'}</span>
      ),
    },
    {
      id: 'operatingHours',
      header: 'Op. Hours',
      sortable: true,
      numeric: true,
      hiddenByDefault: true,
      width: 'w-28',
      cell: (component) => component.operatingHours.toLocaleString('en-GB'),
    },
    {
      id: 'lastMeasurementAt',
      header: 'Last Reading',
      sortable: true,
      hiddenByDefault: true,
      width: 'w-32',
      cell: (component) => <span className="text-xs">{formatRelative(component.lastMeasurementAt)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-32',
      cell: (component) => <StatusBadge kind="health" value={component.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Components"
        subtitle="Every monitored component with its current health, risk score and predicted failure window."
        actions={
          <ExportMenu
            rows={(data?.items ?? []) as unknown as Record<string, unknown>[]}
            fileName="ess-components"
            columns={[
              { key: 'componentId', header: 'Component ID' },
              { key: 'type', header: 'Type' },
              { key: 'manufacturer', header: 'Manufacturer' },
              { key: 'partNumber', header: 'Part Number' },
              { key: 'serialNumber', header: 'Serial Number' },
              { key: 'lotNumber', header: 'Lot' },
              { key: 'healthScore', header: 'Health Score' },
              { key: 'riskScore', header: 'Risk Score' },
              { key: 'riskLevel', header: 'Risk Level' },
              { key: 'anomalyScore', header: 'Anomaly Score' },
              { key: 'failureProbability', header: 'Failure Probability' },
              { key: 'failureWindow', header: 'Failure Window' },
              { key: 'potentialFailureMode', header: 'Potential Failure Mode' },
              { key: 'operatingHours', header: 'Operating Hours' },
              { key: 'status', header: 'Status' },
            ]}
          />
        }
      >
        <FilterBar
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search component ID, serial, part number or manufacturer…"
          filters={filters}
          values={table.filters}
          onFilterChange={table.setFilter}
          onClear={table.clearFilters}
        />
      </PageHeader>

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(component) => component.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={() => void refetch()}
        onRowClick={(component) => navigate(`/components/${component.componentId}`)}
        pagination={data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="Monitored ESS components with health, risk, anomaly score and predicted failure window."
        emptyTitle="No components match these filters"
        emptyDescription="Adjust the type, lot or risk filters, or search for a specific component or serial number."
        emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
      />
    </div>
  );
}
