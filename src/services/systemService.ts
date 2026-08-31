import { get, put } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { resolve } from '@/api/mockTransport';
import type { PlatformSettings, SystemHealth } from '@/types/system';
import type { AuditEntry } from '@/types/audit';
import type { Paginated, QueryParams } from '@/types/common';
import { mockSettings, mockSystemHealth } from '@/data/mockSystem';
import { mockAuditTrail } from '@/data/mockAudit';
import { queryCollection } from '@/utils/collections';

let settings: PlatformSettings = structuredClone(mockSettings);

export const systemService = {
  async getSystemHealth(): Promise<SystemHealth> {
    return resolve(
      () => mockSystemHealth,
      () => get<SystemHealth>(endpoints.system.health),
    );
  },

  async getSettings(): Promise<PlatformSettings> {
    return resolve(
      () => settings,
      () => get<PlatformSettings>(endpoints.system.settings),
    );
  },

  async updateSettings(section: keyof PlatformSettings, values: Record<string, unknown>): Promise<PlatformSettings> {
    return resolve(
      () => {
        settings = { ...settings, [section]: { ...settings[section], ...values } };
        return settings;
      },
      () => put<PlatformSettings, { section: string; values: Record<string, unknown> }>(
        endpoints.system.settings,
        { section, values },
      ),
    );
  },

  async getAuditTrail(params?: QueryParams): Promise<Paginated<AuditEntry>> {
    return resolve(
      () => queryCollection(mockAuditTrail, params, ['actor', 'resourceType', 'resourceId', 'action']),
      () => get<Paginated<AuditEntry>>(endpoints.audit.list, { params }),
    );
  },
};
