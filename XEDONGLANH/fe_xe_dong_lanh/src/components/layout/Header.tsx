"use client";

import { Bell, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLogout } from "@/hooks/useAuth";
import { useNotificationStore } from "@/store/useNotificationStore";
import { User } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { useSocket } from "@/components/realtime/useSocket";
import { roleLabel } from "@/lib/utils";
import { NotificationMenu } from "./NotificationMenu";

export function Header({ user }: { user: User }) {
  const logout = useLogout();
  const unread = useNotificationStore((state) => state.unreadCount);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { connected } = useSocket();

  useEffect(() => {
    const closeMenu = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  const toggleNotifications = () => {
    setOpen((value) => !value);
    if (!open) markAllRead();
  };
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-cyan-400/10 bg-ocean-950/85 px-4 backdrop-blur md:px-7">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-cyan-400">
          Giám sát trực tuyến
        </p>
        <p className="hidden text-sm text-white/45 sm:block">
          {connected
            ? "Đang nhận tín hiệu thời gian thực"
            : "Đang chờ kết nối trực tuyến"}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative" ref={menuRef}>
          <button
            aria-label="Mở thông báo"
            className="relative rounded-lg border border-ocean-600 p-2.5 text-white/65 transition hover:border-cyan-400/40 hover:text-white"
            onClick={toggleNotifications}
          >
            <Bell size={17} />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-status-critical px-1.5 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
          {open && <NotificationMenu onClose={() => setOpen(false)} />}
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium">{user.name}</p>
          <Badge tone={user.role === "ADMIN" ? "info" : "ok"}>
            {roleLabel(user.role)}
          </Badge>
        </div>
        <button
          aria-label="Đăng xuất"
          className="rounded-lg p-2.5 text-white/50 transition hover:bg-ocean-700 hover:text-white"
          onClick={() => logout.mutate()}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
