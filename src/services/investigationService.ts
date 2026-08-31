import { get, patch, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { notFound, resolve } from '@/api/mockTransport';
import type { Paginated, QueryParams } from '@/types/common';
import type { Investigation, InvestigationDraft, InvestigationStatus } from '@/types/investigation';
import { mockInvestigations } from '@/data/mockInvestigations';
import { findComponent } from '@/data/mockComponents';
import { queryCollection } from '@/utils/collections';

let investigations: Investigation[] = [...mockInvestigations];

export const investigationService = {
  async getInvestigations(params?: QueryParams): Promise<Paginated<Investigation>> {
    return resolve(
      () => queryCollection(investigations, params, ['caseId', 'title', 'componentId', 'lotNumber', 'assignedTo']),
      () => get<Paginated<Investigation>>(endpoints.investigations.list, { params }),
    );
  },

  async getInvestigation(caseId: string): Promise<Investigation> {
    return resolve(
      () => investigations.find((entry) => entry.caseId === caseId) ?? notFound('Investigation', caseId),
      () => get<Investigation>(endpoints.investigations.detail(caseId)),
    );
  },

  async create(draft: InvestigationDraft, openedBy: string): Promise<Investigation> {
    return resolve(
      () => {
        const component = draft.componentId ? findComponent(draft.componentId) : undefined;
        const created: Investigation = {
          id: `inv-${crypto.randomUUID().slice(0, 8)}`,
          caseId: `CASE-2026-${200 + investigations.length}`,
          title: draft.title,
          issue: draft.issue,
          severity: draft.severity,
          status: 'open',
          componentId: draft.componentId,
          componentType: component?.type ?? null,
          lotId: draft.lotId ?? component?.lotId ?? null,
          lotNumber: component?.lotNumber ?? null,
          anomalyId: draft.anomalyId,
          assignedTo: draft.assignedTo,
          assignedRole: 'qa-engineer',
          openedBy,
          openedAt: new Date().toISOString(),
          dueDate: draft.dueDate,
          rootCause: null,
          resolution: null,
          approvedBy: null,
          approvedAt: null,
          closedAt: null,
          notes: [
            {
              id: `note-${crypto.randomUUID().slice(0, 8)}`,
              author: openedBy,
              authorRole: 'qa-engineer',
              createdAt: new Date().toISOString(),
              body: 'Case opened.',
              statusChange: 'open',
            },
          ],
        };
        investigations = [created, ...investigations];
        return created;
      },
      () => post<Investigation, InvestigationDraft>(endpoints.investigations.create, draft),
    );
  },

  async updateStatus(
    caseId: string,
    status: InvestigationStatus,
    payload: { actor: string; note?: string; rootCause?: string; resolution?: string },
  ): Promise<Investigation> {
    return resolve(
      () => {
        investigations = investigations.map((investigation) => {
          if (investigation.caseId !== caseId) return investigation;

          const now = new Date().toISOString();
          return {
            ...investigation,
            status,
            rootCause: payload.rootCause ?? investigation.rootCause,
            resolution: payload.resolution ?? investigation.resolution,
            approvedBy: status === 'approved' ? payload.actor : investigation.approvedBy,
            approvedAt: status === 'approved' ? now : investigation.approvedAt,
            closedAt: status === 'closed' ? now : investigation.closedAt,
            notes: payload.note
              ? [
                  ...investigation.notes,
                  {
                    id: `note-${crypto.randomUUID().slice(0, 8)}`,
                    author: payload.actor,
                    authorRole: 'qa-engineer',
                    createdAt: now,
                    body: payload.note,
                    statusChange: status,
                  },
                ]
              : investigation.notes,
          };
        });

        return investigations.find((entry) => entry.caseId === caseId) ?? notFound('Investigation', caseId);
      },
      () => patch<Investigation, typeof payload & { status: InvestigationStatus }>(
        endpoints.investigations.status(caseId),
        { ...payload, status },
      ),
    );
  },
};
