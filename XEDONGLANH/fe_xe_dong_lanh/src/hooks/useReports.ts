"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { api, getData } from "@/lib/api";
import { PaginatedReports, SessionReportDetail } from "@/types";

export interface ReportFilters {
  vehicleId?: string;
  status?: "ACTIVE" | "COMPLETED";
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

function reportQuery(filters: ReportFilters): string {
  const params = new URLSearchParams();
  if (filters.vehicleId) params.set("vehicleId", filters.vehicleId);
  if (filters.status) params.set("status", filters.status);
  if (filters.from) params.set("from", new Date(filters.from).toISOString());
  if (filters.to) {
    const end = new Date(filters.to);
    end.setHours(23, 59, 59, 999);
    params.set("to", end.toISOString());
  }
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  return params.toString();
}

export function useReports(filters: ReportFilters) {
  return useQuery({
    queryKey: ["reports", filters],
    queryFn: () =>
      getData<PaginatedReports>(`/reports/sessions?${reportQuery(filters)}`),
  });
}

export function useReportDetail(id: string) {
  return useQuery({
    queryKey: ["reports", id],
    queryFn: () => getData<SessionReportDetail>(`/reports/sessions/${id}`),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === "ACTIVE" ? 15_000 : false,
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: async (report: {
      sessionId: string;
      vehicleCode: string;
      startedAt: string;
    }) => {
      const response = await api.get<Blob>(
        `/reports/sessions/${report.sessionId}/export`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `bao-cao-${report.vehicleCode}-${report.startedAt.slice(0, 10)}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    },
  });
}
