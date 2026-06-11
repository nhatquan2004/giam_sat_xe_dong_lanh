"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getData, postData } from "@/lib/api";
import { useVehicleStore } from "@/store/useVehicleStore";
import { MonitoringSession } from "@/types";

export function useCurrentMonitoring(vehicleId: string) {
  return useQuery({
    queryKey: ["monitoring", vehicleId, "current"],
    queryFn: () =>
      getData<MonitoringSession | null>(
        `/vehicles/${vehicleId}/monitoring/current`,
      ),
    enabled: Boolean(vehicleId),
  });
}

function useMonitoringMutation(vehicleId: string, action: "start" | "stop") {
  const queryClient = useQueryClient();
  const updateStatus = useVehicleStore((state) => state.updateStatus);

  return useMutation({
    mutationFn: () =>
      postData<MonitoringSession>(
        `/vehicles/${vehicleId}/monitoring/${action}`,
      ),
    onSuccess: () => {
      updateStatus(vehicleId, action === "start" ? "ACTIVE" : "INACTIVE");
      void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      void queryClient.invalidateQueries({ queryKey: ["vehicles", vehicleId] });
      void queryClient.invalidateQueries({
        queryKey: ["monitoring", vehicleId],
      });
      void queryClient.invalidateQueries({ queryKey: ["events", vehicleId] });
    },
  });
}

export function useStartMonitoring(vehicleId: string) {
  return useMonitoringMutation(vehicleId, "start");
}

export function useStopMonitoring(vehicleId: string) {
  return useMonitoringMutation(vehicleId, "stop");
}
