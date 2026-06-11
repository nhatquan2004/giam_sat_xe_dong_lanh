"use client";

import { useEffect } from "react";
import { BellRing, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/store/useNotificationStore";

function NotificationToast({ id }: { id: string }) {
  const item = useNotificationStore((state) =>
    state.items.find((notification) => notification.id === id),
  );
  const dismiss = useNotificationStore((state) => state.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(id), 8000);
    return () => window.clearTimeout(timer);
  }, [dismiss, id]);

  if (!item) return null;
  const activity = item.kind === "MONITORING_ACTIVITY";
  const critical = item.severity === "critical";
  const warning = item.severity === "warning";
  const Icon = activity ? CheckCircle2 : BellRing;

  return (
    <div
      className={cn(
        "ocean-card flex w-[min(380px,calc(100vw-32px))] gap-3 p-4 shadow-xl",
        critical && "border-status-critical/40",
        warning && "border-status-warning/40",
        activity && "border-cyan-400/35",
      )}
    >
      <Icon
        className={cn(
          critical && "text-status-critical",
          warning && "text-status-warning",
          activity && "text-cyan-400",
        )}
        size={20}
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase text-white/65">
          {item.title}
        </p>
        <p className="mt-1 text-sm text-white">{item.message}</p>
      </div>
      <button
        aria-label="Đóng thông báo"
        className="text-white/40 hover:text-white"
        onClick={() => dismiss(id)}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function NotificationBanner() {
  const toastIds = useNotificationStore((state) => state.toastIds);
  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-3 md:bottom-6">
      {toastIds.map((id) => (
        <NotificationToast key={id} id={id} />
      ))}
    </div>
  );
}
