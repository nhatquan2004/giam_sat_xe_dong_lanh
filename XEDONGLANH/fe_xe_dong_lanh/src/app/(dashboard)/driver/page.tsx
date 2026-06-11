"use client";

import Link from "next/link";
import { Snowflake, Truck, UserRound } from "lucide-react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/store/useAuthStore";

export default function DriverHomePage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();

  useEffect(() => {
    if (user?.role === "ADMIN") {
      router.replace("/overview");
    }
  }, [router, user]);

  return (
    <>
      <PageHeading
        eyebrow="Khu vực tài xế"
        title={`Xin chào, ${user?.name ?? "tài xế"}`}
        description="Theo dõi nhiệt độ khoang lạnh và sự kiện vận hành của xe được phân công."
      />
      {user?.assignedVehicleId ? (
        <Card className="max-w-xl p-7">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-cyan-400/10 p-4 text-cyan-400">
              <Snowflake size={30} />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold">Xe của bạn đã sẵn sàng</h2>
              <p className="mt-2 text-sm text-white/55">
                Mở màn hình giám sát để xem nhiệt độ thời gian thực và nhật ký
                sự kiện.
              </p>
              <Link
                className="mt-6 inline-block rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-medium text-ocean-950 shadow-accent transition hover:bg-cyan-300"
                href={`/vehicles/${user.assignedVehicleId}`}
              >
                Mở giám sát xe
              </Link>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="max-w-xl p-7">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-status-warning/10 p-4 text-status-warning">
              <Truck size={30} />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Chưa được phân công xe</h2>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Tài khoản tài xế của bạn đã được tạo thành công. Quản trị viên
                cần gán xe trước khi bạn xem nhiệt độ và sự kiện thời gian thực.
              </p>
              <div className="mt-5 flex items-center gap-2 text-sm text-cyan-300">
                <UserRound size={16} />
                Vai trò: Tài xế
              </div>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
