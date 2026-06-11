"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  Download,
  Gauge,
  Route,
  Snowflake,
} from "lucide-react";
import { TempChart } from "@/components/charts/TempChart";
import { VibrationChart } from "@/components/charts/VibrationChart";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useExportReport, useReportDetail } from "@/hooks/useReports";
import { getApiErrorMessage } from "@/lib/api";
import { alertLabel, alertTone, formatDate } from "@/lib/utils";

function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours ? `${hours} giờ ` : ""}${rest} phút`;
}

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const reportQuery = useReportDetail(id);
  const exporter = useExportReport();
  const report = reportQuery.data;

  if (reportQuery.isLoading) return <Skeleton className="h-[620px] w-full" />;
  if (reportQuery.isError || !report) {
    return <Card className="p-6 text-status-critical">{getApiErrorMessage(reportQuery.error)}</Card>;
  }

  const cards = [
    ["Thời lượng", durationLabel(report.durationMinutes), Clock3, "text-cyan-400"],
    ["Quãng đường", `${report.distanceKm.toFixed(2)} km`, Route, "text-status-ok"],
    ["Tốc độ cao nhất", `${report.maxSpeed ?? "--"} km/h`, Gauge, "text-cyan-300"],
    ["Tổng cảnh báo", report.alertCount, AlertTriangle, "text-status-warning"],
  ];

  return (
    <>
      <Link className="mb-5 inline-flex items-center gap-2 text-sm text-white/50 hover:text-cyan-300" href="/reports">
        <ArrowLeft size={16} /> Quay lại báo cáo
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold">{report.vehicleCode}</h1>
            <Badge tone={report.status === "ACTIVE" ? "ok" : "offline"}>
              {report.status === "ACTIVE" ? "Đang hoạt động" : "Đã hoàn thành"}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-white/50">
            {report.licensePlate} · Tài xế: {report.driverName}
          </p>
          <p className="mt-1 text-xs text-white/35">
            {formatDate(report.startedAt)} → {report.endedAt ? formatDate(report.endedAt) : "Đang diễn ra"}
          </p>
        </div>
        <Button disabled={exporter.isPending} onClick={() => exporter.mutate(report)}>
          <Download className="mr-2 inline" size={17} />
          {exporter.isPending ? "Đang tạo file..." : "Xuất báo cáo Excel"}
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, Icon, color]) => {
          const IconComponent = Icon as typeof Route;
          return (
            <Card key={String(label)} className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-white/50">{String(label)}</p>
                <IconComponent className={String(color)} size={19} />
              </div>
              <p className="mt-3 text-2xl font-semibold">{String(value)}</p>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2"><Snowflake className="text-cyan-400" size={18} /><h2 className="font-semibold">Nhiệt độ khoang lạnh</h2></div>
            <span className="text-xs text-white/45">{report.telemetryCount} mẫu</span>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Trung bình</p><p className="mt-1 font-semibold">{report.temperature.average ?? "--"} °C</p></div>
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Thấp nhất</p><p className="mt-1 font-semibold text-status-ok">{report.temperature.minimum ?? "--"} °C</p></div>
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Cao nhất</p><p className="mt-1 font-semibold text-status-critical">{report.temperature.maximum ?? "--"} °C</p></div>
          </div>
          <TempChart data={report.telemetry} />
        </Card>
        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Rung chấn chuyến xe</h2>
            <span className="text-xs text-white/45">Đơn vị g-force</span>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Trung bình</p><p className="mt-1 font-semibold">{report.vibration.average ?? "--"} g</p></div>
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Thấp nhất</p><p className="mt-1 font-semibold">{report.vibration.minimum ?? "--"} g</p></div>
            <div className="rounded-lg bg-ocean-900 p-3"><p className="text-white/40">Cao nhất</p><p className="mt-1 font-semibold text-status-warning">{report.vibration.maximum ?? "--"} g</p></div>
          </div>
          <VibrationChart data={report.telemetry} />
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-cyan-400/10 px-5 py-4">
          <h2 className="font-semibold">Cảnh báo trong chuyến</h2>
        </div>
        {report.alerts.length === 0 ? (
          <p className="py-12 text-center text-sm text-white/45">Chuyến xe không phát sinh cảnh báo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-ocean-900 text-xs uppercase text-white/40"><tr><th className="px-5 py-3">Thời gian</th><th className="px-5 py-3">Loại</th><th className="px-5 py-3">Mô tả</th><th className="px-5 py-3">Giá trị</th><th className="px-5 py-3">Xử lý</th></tr></thead>
              <tbody className="divide-y divide-cyan-400/5">
                {report.alerts.map((alert) => (
                  <tr key={alert._id}>
                    <td className="px-5 py-4 text-white/50">{formatDate(alert.createdAt)}</td>
                    <td className="px-5 py-4"><Badge tone={alertTone(alert.type)}>{alertLabel(alert.type)}</Badge></td>
                    <td className="px-5 py-4 text-white/70">{alert.message}</td>
                    <td className="px-5 py-4">{alert.value}</td>
                    <td className="px-5 py-4"><Badge tone={alert.isAcknowledged ? "ok" : "warning"}>{alert.isAcknowledged ? "Đã xử lý" : "Chưa xử lý"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {exporter.isError && <p className="mt-4 text-sm text-status-critical">{getApiErrorMessage(exporter.error)}</p>}
    </>
  );
}
