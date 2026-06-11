"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useEffect, useState } from "react";
import { createMonitoringSocket } from "@/lib/socket";
import { useAlertStore } from "@/store/useAlertStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useVehicleStore } from "@/store/useVehicleStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { NotificationBanner } from "@/components/dashboard/NotificationBanner";

export const SocketContext = createContext({ connected: false });

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  const updateTelemetry = useVehicleStore((state) => state.updateTelemetry);
  const updateStatus = useVehicleStore((state) => state.updateStatus);
  const addAlert = useAlertStore((state) => state.addAlert);
  const addSensorAlert = useNotificationStore((state) => state.addSensorAlert);
  const addMonitoringActivity = useNotificationStore(
    (state) => state.addMonitoringActivity,
  );
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) return;
    const socket = createMonitoringSocket(token);
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("telemetry:update", (data) => {
      updateTelemetry(data);
      void queryClient.invalidateQueries({
        queryKey: ["telemetry", data.vehicleId],
      });
    });
    socket.on("alert:new", (alert) => {
      addAlert(alert);
      addSensorAlert(alert);
      void queryClient.invalidateQueries({ queryKey: ["alerts"] });
      void queryClient.invalidateQueries({
        queryKey: ["alerts", alert.vehicleId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["events", alert.vehicleId],
      });
    });
    socket.on("monitoring:activity", (activity) => {
      addMonitoringActivity(activity);
      void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      void queryClient.invalidateQueries({
        queryKey: ["events", activity.vehicleId],
      });
    });
    socket.on("vehicle:status", ({ vehicleId, status }) => {
      updateStatus(vehicleId, status);
      void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      void queryClient.invalidateQueries({
        queryKey: ["monitoring", vehicleId, "current"],
      });
      void queryClient.invalidateQueries({ queryKey: ["events", vehicleId] });
    });

    return () => {
      setConnected(false);
      socket.disconnect();
    };
  }, [
    addAlert,
    addMonitoringActivity,
    addSensorAlert,
    queryClient,
    token,
    updateStatus,
    updateTelemetry,
  ]);

  return (
    <SocketContext.Provider value={{ connected }}>
      {children}
      <NotificationBanner />
    </SocketContext.Provider>
  );
}
