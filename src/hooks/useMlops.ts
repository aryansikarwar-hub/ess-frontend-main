import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mlopsService } from '@/services/mlopsService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useModels() {
  return useQuery({ queryKey: queryKeys.models, queryFn: () => mlopsService.getModels() });
}

export function useDriftSignals() {
  return useQuery({ queryKey: queryKeys.drift, queryFn: () => mlopsService.getDrift() });
}

export function useTrainingRuns() {
  return useQuery({ queryKey: queryKeys.trainingRuns, queryFn: () => mlopsService.getTrainingRuns() });
}

export function usePromoteModel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ modelId, version }: { modelId: string; version: string }) =>
      mlopsService.promote(modelId, version),
    onSuccess: (model) => {
      queryClient.invalidateQueries({ queryKey: ['mlops'] });
      toast.success('Model promoted', `${model.name} ${model.productionVersion} is now serving production traffic.`);
    },
    onError: () => toast.error('Promotion failed', 'The model version was not promoted.'),
  });
}
