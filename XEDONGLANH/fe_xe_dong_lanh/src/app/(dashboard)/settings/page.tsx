"use client";

import { ShieldCheck, UserRound } from "lucide-react";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/store/useAuthStore";
import { roleLabel } from "@/lib/utils";

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  return (
    <>
      <PageHeading
        eyebrow="Tài khoản"
        title="Cài đặt"
        description="Thông tin phiên đăng nhập và quyền truy cập hiện tại."
      />
      <Card className="max-w-xl p-6">
        <div className="flex items-center gap-4 border-b border-cyan-400/10 pb-5">
          <div className="rounded-full bg-cyan-400/10 p-4 text-cyan-400">
            <UserRound size={26} />
          </div>
          <div>
            <p className="text-xl font-medium">{user?.name}</p>
            <p className="text-sm text-white/50">{user?.email}</p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-white/55">
            <ShieldCheck size={17} />
            Vai trò hệ thống
          </span>
          <Badge tone={user?.role === "ADMIN" ? "info" : "ok"}>
            {roleLabel(user?.role)}
          </Badge>
        </div>
        {user?.role === "DRIVER" && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-white/55">Mã xe được phân công</span>
            <span className="font-mono text-cyan-300">
              {user.assignedVehicleId ?? "Chưa được gán xe"}
            </span>
          </div>
        )}
      </Card>
    </>
  );
}
