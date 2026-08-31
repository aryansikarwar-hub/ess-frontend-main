import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryParams } from '@/types/common';
import type { Report, ReportFormat, ReportRequest } from '@/types/report';
import { reportService } from '@/services/reportService';
import { toast } from '@/stores/notificationStore';
import { queryKeys } from './queryKeys';

export function useReports(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.reports(params),
    queryFn: () => reportService.getReports(params),
    placeholderData: (previous) => previous,
  });
}

export function useGenerateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ReportRequest) => reportService.generate(request),
    onSuccess: (report) => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report queued', `${report.reportId} will appear here when generation finishes.`);
    },
    onError: () => toast.error('Report could not be queued'),
  });
}

export function useDownloadReport() {
  return useMutation({
    mutationFn: ({ report, format }: { report: Report; format: ReportFormat }) =>
      reportService.download(report, format),
    onError: () => toast.error('Download failed', 'The report file could not be retrieved.'),
  });
}
