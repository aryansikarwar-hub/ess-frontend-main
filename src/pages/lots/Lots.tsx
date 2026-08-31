import { useNavigate } from 'react-router-dom';
import { Database } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterBar, type FilterDefinition } from '@/components/common/FilterBar';
import { ExportMenu } from '@/components/common/ExportMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { HealthScore } from '@/components/common/HealthScore';
import { Badge } from '@/components/ui/badge';
import { useLots } from '@/hooks/useLots';
import { useTableState } from '@/hooks/useTableState';
import type { Lot } from '@/types/lot';
import { ESS_PROFILES, TEST_STATUSES } from '@/types/lot';
import { HEALTH_STATUSES, RISK_LEVELS } from '@/types/common';
import { HEALTH_STATUS_LABELS, RISK_LEVEL_LABELS } from '@/utils/riskUtils';
import { formatDate } from '@/utils/dateUtils';
import { formatInteger, formatPercent } from '@/utils/formatting';
import { mockLots } from '@/data/mockLots';
import { titleCase } from '@/utils/formatting';

const FILTER_KEYS = ['status', 'riskLevel', 'testStatus', 'product', 'essProfile'];

export default function Lots() {
  const navigate = useNavigate();
  const table = useTableState({
    defaultSort: { field: 'testDate', direction: 'desc' },
    filterKeys: FILTER_KEYS,
  });

  const { data, isLoading, isFetching, error, refetch } = useLots(table.queryParams);

  // Options are derived from the dataset so a filter can never offer a value
  // that matches nothing.
  const filters: FilterDefinition[] = [
    {
      key: 'status',
      label: 'Health',
      options: HEALTH_STATUSES.map((status) => ({
        label: HEALTH_STATUS_LABELS[status],
        value: status,
        count: mockLots.filter((lot) => lot.status === status).length,
      })),
    },
    {
      key: 'riskLevel',
      label: 'Risk',
      options: RISK_LEVELS.map((level) => ({
        label: RISK_LEVEL_LABELS[level],
        value: level,
        count: mockLots.filter((lot) => lot.riskLevel === level).length,
      })),
    },
    {
      key: 'testStatus',
      label: 'Test status',
      options: TEST_STATUSES.map((status) => ({
        label: titleCase(status),
        value: status,
        count: mockLots.filter((lot) => lot.testStatus === status).length,
      })),
    },
    {
      key: 'product',
      label: 'Product',
      options: Array.from(new Set(mockLots.map((lot) => lot.product))).map((product) => ({
        label: product,
        value: product,
      })),
    },
    {
      key: 'essProfile',
      label: 'ESS profile',
      options: ESS_PROFILES.map((profile) => ({ label: profile, value: profile })),
    },
  ];

  const columns: DataTableColumn<Lot>[] = [
    {
      id: 'lotNumber',
      header: 'Lot ID',
      sortable: true,
      locked: true,
      primary: true,
      width: 'w-36',
      cell: (lot) => <span className="ident-sm font-semibold">{lot.lotNumber}</span>,
    },
    {
      id: 'product',
      header: 'Product',
      sortable: true,
      cell: (lot) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{lot.product}</p>
          <p className="truncate text-2xs text-muted-foreground">
            {lot.productCode} · {lot.customer}
          </p>
        </div>
      ),
    },
    {
      id: 'batch',
      header: 'Batch',
      sortable: true,
      width: 'w-32',
      cell: (lot) => <span className="ident-sm">{lot.batch}</span>,
    },
    {
      id: 'componentCount',
      header: 'Components',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (lot) => formatInteger(lot.componentCount),
    },
    {
      id: 'testDate',
      header: 'Test Date',
      sortable: true,
      width: 'w-28',
      cell: (lot) => <span className="text-xs">{formatDate(lot.testDate)}</span>,
    },
    {
      id: 'healthScore',
      header: 'Health',
      sortable: true,
      width: 'w-40',
      cell: (lot) => <HealthScore value={lot.healthScore} variant="bar" label={`${lot.lotNumber} health`} />,
    },
    {
      id: 'riskScore',
      header: 'Risk',
      sortable: true,
      width: 'w-32',
      cell: (lot) => <RiskBadge level={lot.riskLevel} score={lot.riskScore} showScore />,
    },
    {
      id: 'anomalyCount',
      header: 'Anomalies',
      sortable: true,
      numeric: true,
      width: 'w-28',
      cell: (lot) => (
        <span className="inline-flex items-center gap-1.5">
          <span className="tabular-nums">{formatInteger(lot.anomalyCount)}</span>
          {lot.criticalAnomalyCount > 0 ? (
            <Badge variant="critical" size="sm">
              {lot.criticalAnomalyCount} crit
            </Badge>
          ) : null}
        </span>
      ),
    },
    {
      id: 'yieldPercent',
      header: 'Yield',
      sortable: true,
      numeric: true,
      width: 'w-24',
      hiddenByDefault: true,
      cell: (lot) => formatPercent(lot.yieldPercent, { precision: 1 }),
    },
    {
      id: 'essProfile',
      header: 'ESS Profile',
      hiddenByDefault: true,
      cell: (lot) => <span className="text-xs">{lot.essProfile}</span>,
    },
    {
      id: 'owner',
      header: 'Owner',
      sortable: true,
      hiddenByDefault: true,
      width: 'w-36',
      cell: (lot) => <span className="text-xs">{lot.owner}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-32',
      cell: (lot) => <StatusBadge kind="health" value={lot.status} />,
    },
    {
      id: 'testStatus',
      header: 'Test',
      width: 'w-32',
      cell: (lot) => <StatusBadge kind="test" value={lot.testStatus} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Lots"
        subtitle="Screening lots across every programme, with health, risk and anomaly counts rolled up from their components."
        actions={
          <ExportMenu
            rows={(data?.items ?? []) as unknown as Record<string, unknown>[]}
            fileName="ess-lots"
            columns={[
              { key: 'lotNumber', header: 'Lot ID' },
              { key: 'product', header: 'Product' },
              { key: 'productCode', header: 'Product Code' },
              { key: 'batch', header: 'Batch' },
              { key: 'customer', header: 'Customer' },
              { key: 'essProfile', header: 'ESS Profile' },
              { key: 'componentCount', header: 'Components' },
              { key: 'testDate', header: 'Test Date' },
              { key: 'testStatus', header: 'Test Status' },
              { key: 'healthScore', header: 'Health Score' },
              { key: 'riskScore', header: 'Risk Score' },
              { key: 'riskLevel', header: 'Risk Level' },
              { key: 'anomalyCount', header: 'Anomalies' },
              { key: 'yieldPercent', header: 'Yield %' },
              { key: 'status', header: 'Status' },
              { key: 'owner', header: 'Owner' },
            ]}
          />
        }
      >
        <FilterBar
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search lot, product, batch or customer…"
          filters={filters}
          values={table.filters}
          onFilterChange={table.setFilter}
          onClear={table.clearFilters}
        />
      </PageHeader>

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(lot) => lot.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={() => void refetch()}
        onRowClick={(lot) => navigate(`/lots/${lot.id}`)}
        pagination={data?.pagination}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.toggleSort}
        caption="ESS screening lots with health, risk, anomaly counts and test status."
        emptyTitle="No lots match these filters"
        emptyDescription="Try clearing a filter, or widening the search. Newly registered lots appear here once their traveller is created."
        emptyAction={{ label: 'Clear filters', onClick: table.clearFilters }}
      />

      {data && data.pagination.total === 0 && table.activeFilterCount === 0 ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Database className="size-3.5" aria-hidden="true" />
          No lots have been registered yet. Upload measurement data to create the first one.
        </p>
      ) : null}
    </div>
  );
}
