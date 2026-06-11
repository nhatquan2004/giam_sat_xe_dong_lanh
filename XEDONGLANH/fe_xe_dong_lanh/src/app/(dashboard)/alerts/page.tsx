"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Siren } from "lucide-react";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAcknowledgeAlert, useAlerts } from "@/hooks/useAlerts";
import { useVehicles } from "@/hooks/useVehicles";
import { alertLabel, alertTone, formatDate } from "@/lib/utils";
import { AlertType } from "@/types";

export default function AlertsPage() {
  const alerts = useAlerts();
  const { vehicles } = useVehicles();
  const acknowledge = useAcknowledgeAlert();
  const [type, setType] = useState<AlertType | "">("");
  const [vehicleId, setVehicleId] = useState("");
  const [state, setState] = useState("");
  const filtered = useMemo(
    () =>
      (alerts.data ?? []).filter(
        (alert) =>
          (!type || alert.type === type) &&
          (!vehicleId || alert.vehicleId === vehicleId) &&
          (!state ||
            (state === "OPEN" ? !alert.isAcknowledged : alert.isAcknowledged)),
      ),
    [alerts.data, state, type, vehicleId],
  );
  const today = new Date().toDateString();
  const todayCount = (alerts.data ?? []).filter(
    (alert) => new Date(alert.createdAt).toDateString() === today,
  ).length;
  const open = (alerts.data ?? []).filter(
    (alert) => !alert.isAcknowledged,
  ).length;
  const critical = (alerts.data ?? []).filter((alert) =>
    alert.type.includes("CRITICAL"),
  ).length;

  return (
    <>
      <PageHeading
        eyebrow="An toàn chuỗi lạnh"
        title="Cảnh báo"
        description="Kiểm tra và xác nhận các sự cố nhiệt độ, rung chấn hoặc mất kết nối."
      />
      <section className="mb-6 grid gap-4 md:grid-cols-3">
        {[
          {
            label: "Tổng hôm nay",
            value: todayCount,
            icon: AlertTriangle,
            color: "text-cyan-400",
          },
          {
            label: "Chưa xử lý",
            value: open,
            icon: Siren,
            color: "text-status-warning",
          },
          {
            label: "Nguy cấp",
            value: critical,
            icon: CheckCircle2,
            color: "text-status-critical",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-5">
            <Icon size={19} className={color} />
            <p className="mt-3 text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-sm text-white/50">{label}</p>
          </Card>
        ))}
      </section>
      <Card className="mb-5 flex flex-wrap gap-3 p-4">
        <select
          className="ocean-input w-auto min-w-44"
          value={type}
          onChange={(event) => setType(event.target.value as AlertType | "")}
        >
          <option value="">Tất cả loại</option>
          <option value="TEMP_WARNING">Nhiệt độ cảnh báo</option>
          <option value="TEMP_CRITICAL">Nhiệt độ nguy cấp</option>
          <option value="VIBRATION_WARNING">Rung chấn cảnh báo</option>
          <option value="VIBRATION_CRITICAL">Rung chấn nguy cấp</option>
          <option value="SHOCK">Va đập mạnh</option>
          <option value="ROLLOVER">Nguy cơ lật xe</option>
          <option value="CONNECTION_LOST">Mất kết nối</option>
        </select>
        <select
          className="ocean-input w-auto min-w-44"
          value={vehicleId}
          onChange={(event) => setVehicleId(event.target.value)}
        >
          <option value="">Tất cả xe</option>
          {vehicles.map((vehicle) => (
            <option key={vehicle._id} value={vehicle._id}>
              {vehicle.vehicleCode}
            </option>
          ))}
        </select>
        <select
          className="ocean-input w-auto min-w-44"
          value={state}
          onChange={(event) => setState(event.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="OPEN">Chưa xử lý</option>
          <option value="DONE">Đã xử lý</option>
        </select>
      </Card>
      <Card className="overflow-x-auto">
        {alerts.isLoading ? (
          <Skeleton className="m-5 h-44" />
        ) : (
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="p-4">Loại</th>
                <th className="p-4">Xe</th>
                <th className="p-4">Thông điệp</th>
                <th className="p-4">Thời gian</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((alert) => (
                <tr key={alert._id} className="border-t border-cyan-400/10">
                  <td className="p-4">
                    <Badge tone={alertTone(alert.type)}>
                      {alertLabel(alert.type)}
                    </Badge>
                  </td>
                  <td className="p-4 text-cyan-300">
                    {vehicles.find((vehicle) => vehicle._id === alert.vehicleId)
                      ?.vehicleCode ?? alert.vehicleId.slice(-6)}
                  </td>
                  <td className="max-w-sm p-4 text-white/70">
                    {alert.message}
                  </td>
                  <td className="whitespace-nowrap p-4 text-white/45">
                    {formatDate(alert.createdAt)}
                  </td>
                  <td className="p-4">
                    <Badge tone={alert.isAcknowledged ? "ok" : "warning"}>
                      {alert.isAcknowledged ? "Đã xử lý" : "Chờ xử lý"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    {!alert.isAcknowledged && (
                      <Button
                        variant="secondary"
                        onClick={() => acknowledge.mutate(alert._id)}
                      >
                        Xác nhận
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
