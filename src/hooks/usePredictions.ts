import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import { predictionService } from '@/services/predictionService';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function usePredictions(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.predictions(params),
    queryFn: () => predictionService.getPredictions(params),
    placeholderData: (previous) => previous,
  });
}

export function usePrediction(componentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.prediction(componentId ?? ''),
    queryFn: () => predictionService.getPredictionForComponent(componentId as string),
    enabled: Boolean(componentId),
  });
}

export function useRecommendations() {
  return useQuery({
    queryKey: queryKeys.recommendations,
    queryFn: () => predictionService.getRecommendations(),
  });
}

/**
 * Acknowledgement records that a human read the recommendation. It never
 * triggers the recommended action — that decision stays with the engineer.
 */
export function useAcknowledgeRecommendation() {
  const queryClient = useQueryClient();
  const userName = useAuthStore((state) => state.user?.name ?? 'Unknown user');

  return useMutation({
    mutationFn: (id: string) => predictionService.acknowledgeRecommendation(id, userName),
    onSuccess: (recommendation) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recommendations });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success('Recommendation acknowledged', recommendation.finding);
    },
    onError: () => {
      toast.error('Could not acknowledge', 'The recommendation was not updated. Please try again.');
    },
  });
}
