"use client";

import Link from "next/link";
import { Bell, CheckCircle2, TriangleAlert } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { useNotificationStore } from "@/store/useNotificationStore";

export function NotificationMenu({ onClose }: { onClose: () => void }) {
  const items = useNotificationStore((state) => state.items);
  const clear = useNotificationStore((state) => state.clear);

  return (
    <div className="absolute right-0 top-12 z-50 w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-xl border border-cyan-400/15 bg-ocean-800 shadow-2xl">
      <div className="flex items-center justify-between border-b border-cyan-400/10 px-4 py-3">
        <div>
          <p className="font-semibold">Thông báo</p>
          <p className="text-xs text-white/45">Cập nhật thời gian thực</p>
        </div>
        {items.length > 0 && (
          <button
            className="text-xs text-cyan-300 hover:text-cyan-200"
            onClick={clear}
          >
            Xóa tất cả
          </button>
        )}
      </div>
      <div className="max-h-96 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-white/45">
            <Bell className="mx-auto mb-3 text-white/25" size={24} />
            Chưa có thông báo mới.
          </div>
        ) : (
          items.map((item) => {
            const activity = item.kind === "MONITORING_ACTIVITY";
            const Icon = activity ? CheckCircle2 : TriangleAlert;
            return (
              <Link
                key={item.id}
                href={activity ? `/vehicles/${item.vehicleId}` : "/alerts"}
                className="flex gap-3 border-b border-cyan-400/5 px-4 py-3 transition hover:bg-ocean-700"
                onClick={onClose}
              >
                <Icon
                  className={activity ? "text-cyan-400" : "text-status-warning"}
                  size={18}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-white/55">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[11px] text-white/30">
                    {formatDate(item.createdAt)}
                  </p>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
