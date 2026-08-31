import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ingestionService } from '@/services/ingestionService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useUploads() {
  return useQuery({
    queryKey: queryKeys.uploads,
    queryFn: () => ingestionService.getUploads(),
    refetchInterval: 5_000,
  });
}

export function useValidationIssues(uploadId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.validationIssues(uploadId ?? ''),
    queryFn: () => ingestionService.getValidationIssues(uploadId as string),
    enabled: Boolean(uploadId),
  });
}

export function useCreateUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (percent: number) => void }) =>
      ingestionService.createUpload(file, onProgress),
    onSuccess: (job) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.uploads });
      toast.info('Upload started', job.fileName);
    },
    onError: () => toast.error('Upload failed', 'The file could not be transferred.'),
  });
}

export function useCancelUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => ingestionService.cancel(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.uploads }),
  });
}

export function useRetryUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => ingestionService.retry(id),
    onSuccess: (job) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.uploads });
      toast.info('Retrying', `${job.fileName} re-entered validation.`);
    },
  });
}
