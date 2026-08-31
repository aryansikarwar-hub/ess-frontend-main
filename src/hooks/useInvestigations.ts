import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import type { InvestigationDraft, InvestigationStatus } from '@/types/investigation';
import { investigationService } from '@/services/investigationService';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useInvestigations(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.investigations(params),
    queryFn: () => investigationService.getInvestigations(params),
    placeholderData: (previous) => previous,
  });
}

export function useInvestigation(caseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.investigation(caseId ?? ''),
    queryFn: () => investigationService.getInvestigation(caseId as string),
    enabled: Boolean(caseId),
  });
}

export function useCreateInvestigation() {
  const queryClient = useQueryClient();
  const userName = useAuthStore((state) => state.user?.name ?? 'Unknown user');

  return useMutation({
    mutationFn: (draft: InvestigationDraft) => investigationService.create(draft, userName),
    onSuccess: (investigation) => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      toast.success('Investigation opened', `${investigation.caseId} assigned to ${investigation.assignedTo}.`);
    },
    onError: () => toast.error('Investigation not created'),
  });
}

export function useUpdateInvestigationStatus() {
  const queryClient = useQueryClient();
  const userName = useAuthStore((state) => state.user?.name ?? 'Unknown user');

  return useMutation({
    mutationFn: ({
      caseId,
      status,
      note,
      rootCause,
      resolution,
    }: {
      caseId: string;
      status: InvestigationStatus;
      note?: string;
      rootCause?: string;
      resolution?: string;
    }) => investigationService.updateStatus(caseId, status, { actor: userName, note, rootCause, resolution }),
    onSuccess: (investigation) => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      toast.success(`${investigation.caseId} updated`, `Status is now ${investigation.status}.`);
    },
    onError: () => toast.error('Case not updated'),
  });
}
