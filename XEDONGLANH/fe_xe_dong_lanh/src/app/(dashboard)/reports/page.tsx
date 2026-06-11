"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  Route,
} from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ReportFilters, useExportReport, useReports } from "@/hooks/useReports";
import { useVehicles } from "@/hooks/useVehicles";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";

const initialFilters: ReportFilters = { page: 1, limit: 10 };

function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours} giờ ${rest} phút` : `${rest} phút`;
}

export default function ReportsPage() {
  const user = useAuthStore((state) => state.user);
  const admin = user?.role === "ADMIN";
  const { vehicles } = useVehicles();
  const [filters, setFilters] = useState<ReportFilters>(initialFilters);
  const reports = useReports(filters);
  const exporter = useExportReport();
  const items = useMemo(() => reports.data?.items ?? [], [reports.data?.items]);
  const pages = Math.max(
    1,
    Math.ceil((reports.data?.total ?? 0) / filters.limit),
  );

  const stats = useMemo(
    () => ({
      total: reports.data?.total ?? 0,
      active: items.filter((item) => item.status === "ACTIVE").length,
      distance: items.reduce((sum, item) => sum + item.distanceKm, 0),
      alerts: items.reduce((sum, item) => sum + item.alertCount, 0),
    }),
    [items, reports.data?.total],
  );

  const updateFilter = <K extends keyof ReportFilters>(
    key: K,
    value: ReportFilters[K],
  ) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));

  return (
    <>
      <PageHeading
        eyebrow="Phân tích vận hành"
        title="Báo cáo chuyến xe"
        description="Theo dõi hiệu suất chuyến, điều kiện khoang lạnh và xuất dữ liệu cảm biến thành Excel."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Tổng phiên", stats.total, FileSpreadsheet, "text-cyan-400"],
          ["Đang hoạt động", stats.active, Activity, "text-status-ok"],
          [
            "Quãng đường trang này",
            `${stats.distance.toFixed(1)} km`,
            Route,
            "text-cyan-300",
          ],
          [
            "Cảnh báo trang này",
            stats.alerts,
            AlertTriangle,
            "text-status-warning",
          ],
        ].map(([label, value, Icon, color]) => {
          const IconComponent = Icon as typeof Activity;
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

      <Card className="mt-6 p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {admin && (
            <label className="text-sm text-white/55">
              Xe
              <select
                className="ocean-input mt-2"
                value={filters.vehicleId ?? ""}
                onChange={(event) =>
                  updateFilter("vehicleId", event.target.value || undefined)
                }
              >
                <option value="">Tất cả xe</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle._id} value={vehicle._id}>
                    {vehicle.vehicleCode} · {vehicle.licensePlate}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm text-white/55">
            Trạng thái
            <select
              className="ocean-input mt-2"
              value={filters.status ?? ""}
              onChange={(event) =>
                updateFilter(
                  "status",
                  (event.target.value || undefined) as ReportFilters["status"],
                )
              }
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="COMPLETED">Đã hoàn thành</option>
            </select>
          </label>
          <label className="text-sm text-white/55">
            Từ ngày
            <input
              className="ocean-input mt-2"
              type="date"
              value={filters.from ?? ""}
              onChange={(event) =>
                updateFilter("from", event.target.value || undefined)
              }
            />
          </label>
          <label className="text-sm text-white/55">
            Đến ngày
            <input
              className="ocean-input mt-2"
              type="date"
              value={filters.to ?? ""}
              onChange={(event) =>
                updateFilter("to", event.target.value || undefined)
              }
            />
          </label>
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        {reports.isLoading ? (
          <Skeleton className="m-5 h-72" />
        ) : reports.isError ? (
          <p className="p-6 text-status-critical">
            {getApiErrorMessage(reports.error)}
          </p>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-white/45">
            <FileSpreadsheet className="mx-auto mb-3 text-white/20" size={32} />
            Chưa có phiên giám sát phù hợp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b border-cyan-400/10 bg-ocean-900 text-xs uppercase text-white/40">
                <tr>
                  <th className="px-5 py-4">Xe / tài xế</th>
                  <th className="px-5 py-4">Thời gian</th>
                  <th className="px-5 py-4">Quãng đường</th>
                  <th className="px-5 py-4">Nhiệt độ</th>
                  <th className="px-5 py-4">Rung chấn</th>
                  <th className="px-5 py-4">Cảnh báo</th>
                  <th className="px-5 py-4">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-400/5">
                {items.map((report) => (
                  <tr
                    key={report.sessionId}
                    className="transition hover:bg-ocean-700/40"
                  >
                    <td className="px-5 py-4">
                      <Link
                        className="font-medium text-cyan-300 hover:text-cyan-200"
                        href={`/reports/${report.sessionId}`}
                      >
                        {report.vehicleCode}
                      </Link>
                      <p className="mt-1 text-xs text-white/40">
                        {report.licensePlate} · {report.driverName}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={report.status === "ACTIVE" ? "ok" : "offline"}
                        >
                          {report.status === "ACTIVE"
                            ? "Đang chạy"
                            : "Hoàn thành"}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs text-white/45">
                        {formatDate(report.startedAt)}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-white/55">
                        <Clock3 size={12} />{" "}
                        {durationLabel(report.durationMinutes)}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-medium">
                      {report.distanceKm.toFixed(2)} km
                    </td>
                    <td className="px-5 py-4">
                      <p>{report.temperature.average ?? "--"} °C TB</p>
                      <p className="mt-1 text-xs text-white/40">
                        {report.temperature.minimum ?? "--"} →{" "}
                        {report.temperature.maximum ?? "--"} °C
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p>{report.vibration.average ?? "--"} g TB</p>
                      <p className="mt-1 text-xs text-white/40">
                        Đỉnh {report.vibration.maximum ?? "--"} g
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={report.alertCount ? "warning" : "ok"}>
                        {report.alertCount}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Button
                        variant="secondary"
                        disabled={exporter.isPending}
                        onClick={() => exporter.mutate(report)}
                      >
                        <FileSpreadsheet className="mr-2 inline" size={15} />{" "}
                        Excel
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-cyan-400/10 px-5 py-4 text-sm text-white/50">
          <span>
            Trang {filters.page}/{pages} · {reports.data?.total ?? 0} phiên
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              disabled={filters.page <= 1}
              onClick={() =>
                setFilters((value) => ({ ...value, page: value.page - 1 }))
              }
            >
              <ChevronLeft size={17} />
            </Button>
            <Button
              variant="ghost"
              disabled={filters.page >= pages}
              onClick={() =>
                setFilters((value) => ({ ...value, page: value.page + 1 }))
              }
            >
              <ChevronRight size={17} />
            </Button>
          </div>
        </div>
      </Card>
      {exporter.isError && (
        <p className="mt-4 text-sm text-status-critical">
          {getApiErrorMessage(exporter.error)}
        </p>
      )}
    </>
  );
}
