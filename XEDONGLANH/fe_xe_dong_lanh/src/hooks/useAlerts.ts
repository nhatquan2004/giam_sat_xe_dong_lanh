"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getData, patchData } from "@/lib/api";
import { useAlertStore } from "@/store/useAlertStore";
import { Alert } from "@/types";
import { useEffect } from "react";

export function useAlerts() {
  const setAlerts = useAlertStore((state) => state.setAlerts);
  const query = useQuery({
    queryKey: ["alerts"],
    queryFn: () => getData<Alert[]>("/alerts"),
  });
  useEffect(() => {
    if (query.data) setAlerts(query.data);
  }, [query.data, setAlerts]);
  return query;
}

export function useAcknowledgeAlert() {
  const client = useQueryClient();
  const acknowledge = useAlertStore((state) => state.acknowledge);
  return useMutation({
    mutationFn: (id: string) => patchData<Alert>(`/alerts/${id}/acknowledge`),
    onSuccess: (alert) => {
      acknowledge(alert._id);
      void client.invalidateQueries({ queryKey: ["alerts"] });
    },
  });
}
