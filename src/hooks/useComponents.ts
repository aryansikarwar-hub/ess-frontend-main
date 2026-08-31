import { useQuery } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import type { MeasurementType } from '@/types/measurement';
import { componentService } from '@/services/componentService';
import { measurementService } from '@/services/measurementService';
import { queryKeys } from './queryKeys';

export function useComponents(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.components(params),
    queryFn: () => componentService.getComponents(params),
    placeholderData: (previous) => previous,
  });
}

export function useComponent(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.component(id ?? ''),
    queryFn: () => componentService.getComponentById(id as string),
    enabled: Boolean(id),
  });
}

export function useComponentsForLot(lotId: string | undefined, params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.componentsForLot(lotId ?? '', params),
    queryFn: () => componentService.getComponentsForLot(lotId as string, params),
    enabled: Boolean(lotId),
    placeholderData: (previous) => previous,
  });
}

export function useExplainability(componentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.explainability(componentId ?? ''),
    queryFn: () => componentService.getExplainability(componentId as string),
    enabled: Boolean(componentId),
  });
}

export function useRootCause(componentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.rootCause(componentId ?? ''),
    queryFn: () => componentService.getRootCause(componentId as string),
    enabled: Boolean(componentId),
  });
}

export function useMeasurementSeries(componentId: string | undefined, type: MeasurementType) {
  return useQuery({
    queryKey: queryKeys.series(componentId ?? '', type),
    queryFn: () => measurementService.getSeries(componentId as string, type),
    enabled: Boolean(componentId),
  });
}

export function useAllMeasurementSeries(componentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.allSeries(componentId ?? ''),
    queryFn: () => measurementService.getAllSeries(componentId as string),
    enabled: Boolean(componentId),
  });
}

export function useMeasurements(componentId: string | undefined, params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.measurements(componentId ?? '', params),
    queryFn: () => measurementService.getMeasurements(componentId as string, params),
    enabled: Boolean(componentId),
    placeholderData: (previous) => previous,
  });
}
