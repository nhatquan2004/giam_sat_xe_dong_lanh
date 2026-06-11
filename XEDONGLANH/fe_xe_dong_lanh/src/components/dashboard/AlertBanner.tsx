"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useAlertStore } from "@/store/useAlertStore";
import { alertLabel, alertTone, cn } from "@/lib/utils";

function AlertToast({ toastKey }: { toastKey: string }) {
  const toast = useAlertStore((state) =>
    state.toasts.find((item) => item.key === toastKey),
  );
  const dismiss = useAlertStore((state) => state.dismissToast);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toastKey), 8000);
    return () => window.clearTimeout(timer);
  }, [dismiss, toastKey]);
  if (!toast) return null;
  const critical = alertTone(toast.type) === "critical";
  return (
    <div
      className={cn(
        "ocean-card flex w-[min(360px,calc(100vw-32px))] gap-3 p-4 shadow-xl",
        critical ? "border-status-critical/40" : "border-status-warning/40",
      )}
    >
      <AlertTriangle
        className={critical ? "text-status-critical" : "text-status-warning"}
        size={20}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-xs font-semibold uppercase",
            critical ? "text-status-critical" : "text-status-warning",
          )}
        >
          {alertLabel(toast.type)}
        </p>
        <p className="mt-1 text-sm text-white">{toast.message}</p>
      </div>
      <button
        aria-label="Đóng"
        className="text-white/40 hover:text-white"
        onClick={() => dismiss(toastKey)}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function AlertBanner() {
  const toasts = useAlertStore((state) => state.toasts);
  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-3 md:bottom-6">
      {toasts.map((toast) => (
        <AlertToast key={toast.key} toastKey={toast.key} />
      ))}
    </div>
  );
}
