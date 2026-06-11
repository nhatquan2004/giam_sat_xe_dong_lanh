"use client";

import { create } from "zustand";
import {
  AlertUpdate,
  MonitoringActivityUpdate,
  RealtimeNotification,
} from "@/types";

interface NotificationState {
  items: RealtimeNotification[];
  toastIds: string[];
  unreadCount: number;
  addSensorAlert: (alert: AlertUpdate) => void;
  addMonitoringActivity: (activity: MonitoringActivityUpdate) => void;
  markAllRead: () => void;
  dismissToast: (id: string) => void;
  clear: () => void;
}

const alertTitle = (type: AlertUpdate["type"]): string => {
  if (type.startsWith("TEMP")) return "Cảnh báo nhiệt độ";
  if (type.startsWith("VIBRATION")) return "Cảnh báo rung chấn";
  if (type === "SHOCK") return "Cảnh báo va đập mạnh";
  if (type === "ROLLOVER") return "Cảnh báo nguy cơ lật xe";
  return "Mất kết nối cảm biến";
};

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  toastIds: [],
  unreadCount: 0,
  addSensorAlert: (alert) =>
    set((state) => {
      const id = `${alert.alertId}-${Date.now()}`;
      const item: RealtimeNotification = {
        id,
        kind: "SENSOR_ALERT",
        title: alertTitle(alert.type),
        message: alert.message,
        createdAt: new Date().toISOString(),
        vehicleId: alert.vehicleId,
        severity:
          alert.type.includes("CRITICAL") || alert.type === "ROLLOVER"
            ? "critical"
            : "warning",
      };
      return {
        items: [item, ...state.items].slice(0, 30),
        toastIds: [...state.toastIds, id],
        unreadCount: state.unreadCount + 1,
      };
    }),
  addMonitoringActivity: (activity) =>
    set((state) => {
      const started = activity.action === "STARTED";
      const id = `${activity.vehicleId}-${activity.action}-${Date.now()}`;
      const item: RealtimeNotification = {
        id,
        kind: "MONITORING_ACTIVITY",
        title: started ? "Xe bắt đầu hoạt động" : "Xe kết thúc hoạt động",
        message: `${activity.driverName} ${
          started ? "đã bắt đầu" : "đã kết thúc"
        } giám sát xe ${activity.vehicleCode}.`,
        createdAt: activity.timestamp,
        vehicleId: activity.vehicleId,
        severity: started ? "success" : "info",
      };
      return {
        items: [item, ...state.items].slice(0, 30),
        toastIds: [...state.toastIds, id],
        unreadCount: state.unreadCount + 1,
      };
    }),
  markAllRead: () => set({ unreadCount: 0 }),
  dismissToast: (id) =>
    set((state) => ({
      toastIds: state.toastIds.filter((toastId) => toastId !== id),
    })),
  clear: () => set({ items: [], toastIds: [], unreadCount: 0 }),
}));
