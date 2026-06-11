"use client";

import { AlertTriangle, Snowflake, Thermometer, Truck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { FleetMap } from "@/components/dashboard/FleetMap";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { VehicleCard } from "@/components/dashboard/VehicleCard";
import { useAlerts } from "@/hooks/useAlerts";
import { useVehicles } from "@/hooks/useVehicles";
import {
  alertLabel,
  alertTone,
  displayTemperature,
  formatDate,
} from "@/lib/utils";

export default function OverviewPage() {
  const { vehicles, isLoading } = useVehicles();
  const alerts = useAlerts();
  const openAlerts = (alerts.data ?? []).filter(
    (alert) => !alert.isAcknowledged,
  );
  const active = vehicles.filter(
    (vehicle) => vehicle.status === "ACTIVE",
  ).length;
  const temperatures = vehicles.flatMap((vehicle) =>
    vehicle.currentTemp === undefined ? [] : [vehicle.currentTemp],
  );
  const average = temperatures.length
    ? temperatures.reduce((sum, value) => sum + value, 0) / temperatures.length
    : undefined;
  const stats = [
    {
      label: "Tổng xe",
      value: vehicles.length,
      icon: Truck,
      tone: "text-cyan-400",
    },
    {
      label: "Xe đang chạy",
      value: active,
      icon: Snowflake,
      tone: "text-status-ok",
    },
    {
      label: "Cảnh báo chưa xử lý",
      value: openAlerts.length,
      icon: AlertTriangle,
      tone: "text-status-critical",
    },
    {
      label: "Nhiệt độ trung bình",
      value: displayTemperature(average),
      icon: Thermometer,
      tone: "text-status-warning",
    },
  ];

  return (
    <>
      <PageHeading
        eyebrow="Điều hành đội xe"
        title="Tổng quan thời gian thực"
        description="Theo dõi vị trí, nhiệt độ và cảnh báo của toàn bộ đoàn xe đông lạnh."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="p-5">
            <Icon className={tone} size={20} />
            <p className="mt-5 text-3xl font-semibold">{value}</p>
            <p className="mt-2 text-sm text-white/48">{label}</p>
          </Card>
        ))}
      </section>
      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card id="map" className="p-4">
          <h2 className="mb-4 text-lg font-medium">Bản đồ GPS trực tuyến</h2>
          <FleetMap vehicles={vehicles} />
        </Card>
        <Card className="p-5">
          <h2 className="text-lg font-medium">Cảnh báo gần đây</h2>
          <div className="mt-4 space-y-3">
            {(alerts.data ?? []).slice(0, 5).map((alert) => (
              <div key={alert._id} className="rounded-lg bg-ocean-900 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={alertTone(alert.type)}>
                    {alertLabel(alert.type)}
                  </Badge>
                  <span className="text-xs text-white/35">
                    {formatDate(alert.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-white/75">{alert.message}</p>
              </div>
            ))}
            {!alerts.data?.length && (
              <p className="text-sm text-white/45">Không có cảnh báo mới.</p>
            )}
          </div>
        </Card>
      </section>
      <section className="mt-7">
        <h2 className="mb-4 text-xl font-medium">Đội xe</h2>
        {isLoading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle._id} vehicle={vehicle} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
