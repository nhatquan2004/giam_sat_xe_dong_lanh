"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";

export default function DashboardIndexPage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  useEffect(() => {
    if (!user) return;
    router.replace(user.role === "ADMIN" ? "/overview" : "/driver");
  }, [router, user]);
  return (
    <p className="text-sm text-white/50">Đang chuyển đến bảng điều khiển...</p>
  );
}
