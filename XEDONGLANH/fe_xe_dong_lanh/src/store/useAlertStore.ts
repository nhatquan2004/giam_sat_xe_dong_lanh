"use client";

import { create } from "zustand";
import { Alert, AlertUpdate } from "@/types";

export interface ToastAlert extends AlertUpdate {
  key: string;
}

interface AlertState {
  alerts: Alert[];
  toasts: ToastAlert[];
  unreadCount: number;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: AlertUpdate) => void;
  acknowledge: (id: string) => void;
  dismissToast: (key: string) => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  toasts: [],
  unreadCount: 0,
  setAlerts: (alerts) =>
    set({
      alerts,
      unreadCount: alerts.filter((alert) => !alert.isAcknowledged).length,
    }),
  addAlert: (alert) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { ...alert, key: `${alert.alertId}-${Date.now()}` },
      ],
      unreadCount: state.unreadCount + 1,
    })),
  acknowledge: (id) =>
    set((state) => ({
      alerts: state.alerts.map((alert) =>
        alert._id === id ? { ...alert, isAcknowledged: true } : alert,
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  dismissToast: (key) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.key !== key),
    })),
}));
