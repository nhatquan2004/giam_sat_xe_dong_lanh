"use client";

import { AlertTriangle, Edit3, MapPin, Snowflake, Waves } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { TempChart } from "@/components/charts/TempChart";
import { VibrationChart } from "@/components/charts/VibrationChart";
import { EventLogTable } from "@/components/dashboard/EventLogTable";
import { FleetMap } from "@/components/dashboard/FleetMap";
import { MonitoringControl } from "@/components/dashboard/MonitoringControl";
import { TempGauge } from "@/components/dashboard/TempGauge";
import { VehicleForm } from "@/components/dashboard/VehicleForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useTelemetry,
  useUpdateVehicle,
  useVehicle,
  useVehicleAlerts,
  useVehicleEvents,
} from "@/hooks/useVehicles";
import { getApiErrorMessage } from "@/lib/api";
import {
  alertLabel,
  alertTone,
  formatDate,
  statusLabel,
  statusTone,
} from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useVehicleStore } from "@/store/useVehicleStore";

function getTelemetrySummary(
  data: ReturnType<typeof useTelemetry>["data"] | undefined,
  key: "temperature" | "vibration",
) {
  const items = (data ?? [])
    .map((item) => {
      const value =
        key === "temperature"
          ? item.temperature
          : item.vibrationPeak ?? item.vibration;
      return typeof value === "number" ? value : null;
    })
    .filter((value): value is number => value !== null);

  if (!items.length) {
    return { average: null, minimum: null, maximum: null };
  }

  return {
    average: items.reduce((sum, value) => sum + value, 0) / items.length,
    minimum: Math.min(...items),
    maximum: Math.max(...items),
  };
}

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const liveVehicle = useVehicleStore((state) => state.vehicles[id]);
  const vehicleQuery = useVehicle(id);
  const telemetry = useTelemetry(id);
  const alerts = useVehicleAlerts(id);
  const events = useVehicleEvents(id);
  const update = useUpdateVehicle(id);
  const [editing, setEditing] = useState(false);

  const vehicle = vehicleQuery.data
    ? { ...vehicleQuery.data, ...liveVehicle }
    : liveVehicle;
  const admin = user?.role === "ADMIN";
  const tempSummary = getTelemetrySummary(telemetry.data, "temperature");
  const vibrationSummary = getTelemetrySummary(telemetry.data, "vibration");

  if (vehicleQuery.isLoading || !vehicle) {
    return <Skeleton className="h-[480px] w-full" />;
  }

  const temperatureThresholds = {
    safe: vehicle.temperatureSafeThreshold ?? -18,
    warning: vehicle.temperatureWarningThreshold ?? -5,
    critical: vehicle.temperatureCriticalThreshold ?? 0,
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold">{vehicle.vehicleCode}</h1>
            <Badge tone={statusTone(vehicle.status)}>
              {statusLabel(vehicle.status)}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-white/50">
            {vehicle.licensePlate} · Tài xế: {vehicle.driverName ?? "Chưa gán"}{" "}
            · Cập nhật: {formatDate(vehicle.lastSeen)}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Ngưỡng nhiệt độ · An toàn: {temperatureThresholds.safe} °C · Cảnh
            báo: {temperatureThresholds.warning} °C · Nguy cấp: {" "}
            {temperatureThresholds.critical} °C
          </p>
        </div>
        {admin && (
          <Button
            variant="secondary"
            onClick={() => setEditing((value) => !value)}
          >
            <Edit3 className="mr-2 inline" size={16} />
            Chỉnh sửa
          </Button>
        )}
      </div>

      {!admin && <MonitoringControl vehicleId={id} />}

      {editing && admin && (
        <Card className="mb-6 max-w-lg p-5">
          <VehicleForm
            initial={vehicle}
            pending={update.isPending}
            error={
              update.isError ? getApiErrorMessage(update.error) : undefined
            }
            submitLabel="Lưu thay đổi"
            onCancel={() => setEditing(false)}
            onSubmit={(values) =>
              update.mutate(values, { onSuccess: () => setEditing(false) })
            }
          />
        </Card>
      )}

      <div
        className={
          admin ? "grid gap-6 xl:grid-cols-[390px_minmax(0,1fr)]" : "max-w-xl"
        }
      >
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm text-white/55">
            <Waves size={16} className="text-cyan-400" />
            Nhiệt độ trực tuyến
          </div>
          <TempGauge
            value={vehicle.currentTemp}
            live={vehicle.status === "ACTIVE"}
            thresholds={temperatureThresholds}
          />
        </Card>
        {admin && (
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2 text-sm text-white/55">
              <MapPin size={16} className="text-cyan-400" />
              Vị trí hiện tại
            </div>
            <FleetMap vehicles={[vehicle]} />
          </Card>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Snowflake className="text-cyan-400" size={18} />
              <h2 className="font-semibold">Lịch sử nhiệt độ</h2>
            </div>
            <span className="text-xs text-white/45">
              {telemetry.data?.length ?? 0} mẫu
            </span>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Trung bình</p>
              <p className="mt-1 font-semibold">
                {tempSummary.average === null
                  ? "--"
                  : `${tempSummary.average.toFixed(1)} °C`}
              </p>
            </div>
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Thấp nhất</p>
              <p className="mt-1 font-semibold text-status-ok">
                {tempSummary.minimum === null
                  ? "--"
                  : `${tempSummary.minimum.toFixed(1)} °C`}
              </p>
            </div>
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Cao nhất</p>
              <p className="mt-1 font-semibold text-status-critical">
                {tempSummary.maximum === null
                  ? "--"
                  : `${tempSummary.maximum.toFixed(1)} °C`}
              </p>
            </div>
          </div>
          <TempChart
            data={telemetry.data ?? []}
            thresholds={temperatureThresholds}
          />
        </Card>

        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Rung chấn đỉnh</h2>
              <Badge tone="warning">Peak</Badge>
            </div>
            <span className="text-xs text-white/45">Đơn vị g-force</span>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Trung bình</p>
              <p className="mt-1 font-semibold">
                {vibrationSummary.average === null
                  ? "--"
                  : `${vibrationSummary.average.toFixed(3)} g`}
              </p>
            </div>
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Thấp nhất</p>
              <p className="mt-1 font-semibold">
                {vibrationSummary.minimum === null
                  ? "--"
                  : `${vibrationSummary.minimum.toFixed(3)} g`}
              </p>
            </div>
            <div className="rounded-lg bg-ocean-900 p-3">
              <p className="text-white/40">Cao nhất</p>
              <p className="mt-1 font-semibold text-status-warning">
                {vibrationSummary.maximum === null
                  ? "--"
                  : `${vibrationSummary.maximum.toFixed(3)} g`}
              </p>
            </div>
          </div>
          <VibrationChart data={telemetry.data ?? []} />
        </Card>
      </div>

      {admin && (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
          <Card className="self-start p-5">
            <div className="mb-4 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400" />
              <h2 className="font-medium">Trạng thái rung / lật gần nhất</h2>
            </div>
            <div className="grid gap-3 text-sm text-white/75 md:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4">
              <div className="rounded-xl border border-cyan-400/8 bg-ocean-900/90 p-4">
                <div className="text-xs uppercase tracking-wide text-white/40">
                  Peak vibration
                </div>
                <div className="mt-2 text-xl font-semibold text-white">
                  {(
                    telemetry.data?.[0]?.vibrationPeak ??
                    telemetry.data?.[0]?.vibration ??
                    0
                  ).toFixed(3)}{" "}
                  g
                </div>
              </div>
              <div className="rounded-xl border border-cyan-400/8 bg-ocean-900/90 p-4">
                <div className="text-xs uppercase tracking-wide text-white/40">
                  Delta
                </div>
                <div className="mt-2 text-xl font-semibold text-white">
                  {(telemetry.data?.[0]?.vibrationDelta ?? 0).toFixed(3)} g
                </div>
              </div>
              <div className="rounded-xl border border-cyan-400/8 bg-ocean-900/90 p-4">
                <div className="text-xs uppercase tracking-wide text-white/40">
                  Roll / Pitch
                </div>
                <div className="mt-2 text-xl font-semibold text-white">
                  {(telemetry.data?.[0]?.rollDeg ?? 0).toFixed(1)}° / {" "}
                  {(telemetry.data?.[0]?.pitchDeg ?? 0).toFixed(1)}°
                </div>
              </div>
              <div className="rounded-xl border border-cyan-400/8 bg-ocean-900/90 p-4">
                <div className="text-xs uppercase tracking-wide text-white/40">
                  Shock / Rollover
                </div>
                <div className="mt-2 text-xl font-semibold text-white">
                  {telemetry.data?.[0]?.shockDetected ? "Shock" : "Normal"} /{" "}
                  {telemetry.data?.[0]?.rolloverDetected ? "Yes" : "No"}
                </div>
              </div>
            </div>
          </Card>

          <Card className="self-start p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-medium">Cảnh báo của xe</h2>
              <span className="rounded-full bg-ocean-900 px-2.5 py-1 text-xs text-white/45">
                {(alerts.data ?? []).length} cảnh báo
              </span>
            </div>
            <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {(alerts.data ?? []).slice(0, 8).map((alert) => (
                <div
                  key={alert._id}
                  className="rounded-xl border border-cyan-400/8 bg-ocean-900/90 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Badge tone={alertTone(alert.type)}>
                      {alertLabel(alert.type)}
                    </Badge>
                    <span className="shrink-0 text-xs text-white/35">
                      {formatDate(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/70">
                    {alert.message}
                  </p>
                </div>
              ))}
              {!alerts.data?.length && (
                <div className="rounded-xl border border-dashed border-cyan-400/10 bg-ocean-900/60 p-6 text-center text-sm text-white/45">
                  Chưa có cảnh báo nào.
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <Card className="mt-6 overflow-hidden">
        <h2 className="px-5 pt-5 text-lg font-medium">Nhật ký sự kiện</h2>
        <EventLogTable events={events.data ?? []} />
      </Card>
    </>
  );
}
