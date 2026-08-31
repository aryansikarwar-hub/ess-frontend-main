import { get } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { Lot, LotSummary, LotTimelineEntry } from '@/types/lot';
import { buildLotSummary, buildLotTimeline, findLot, mockLots } from '@/data/mockLots';
import { componentsForLot } from '@/data/mockComponents';
import { queryCollection } from '@/utils/collections';

export const lotService = {
  async getLots(params?: QueryParams): Promise<Paginated<Lot>> {
    return resolve(
      () => queryCollection(mockLots, params, ['lotNumber', 'product', 'productCode', 'batch', 'customer', 'programme']),
      () => get<Paginated<Lot>>(endpoints.lots.list, { params }),
    );
  },

  async getLotById(id: string): Promise<Lot> {
    return resolve(
      () => findLot(id) ?? notFound('Lot', id),
      () => get<Lot>(endpoints.lots.detail(id)),
    );
  },

  async getLotSummary(id: string): Promise<LotSummary> {
    return resolve(
      () => {
        const lot = findLot(id);
        if (!lot) return notFound('Lot', id);
        const components = componentsForLot(lot.id);
        const atRisk = components.filter((c) => c.riskLevel === 'high' || c.riskLevel === 'critical').length;
        const healthy = components.filter((c) => c.status === 'healthy').length;
        return buildLotSummary(lot, atRisk, healthy);
      },
      () => get<LotSummary>(endpoints.lots.summary(id)),
    );
  },

  async getLotTimeline(id: string): Promise<LotTimelineEntry[]> {
    return resolve(
      () => {
        const lot = findLot(id);
        return lot ? buildLotTimeline(lot) : notFound('Lot', id);
      },
      () => get<LotTimelineEntry[]>(endpoints.lots.timeline(id)),
    );
  },

  /** Lightweight list used to populate filter dropdowns without paging. */
  async getLotOptions(): Promise<{ label: string; value: string }[]> {
    return resolve(
      () => mockLots.map((lot) => ({ label: lot.lotNumber, value: lot.id })),
      async () => {
        const page = await get<Paginated<Lot>>(endpoints.lots.list, { params: { pageSize: 500 } });
        return page.items.map((lot) => ({ label: lot.lotNumber, value: lot.id }));
      },
    );
  },
};
