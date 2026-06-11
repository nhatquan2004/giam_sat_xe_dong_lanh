"use client";

import { Clock3, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  useCurrentMonitoring,
  useStartMonitoring,
  useStopMonitoring,
} from "@/hooks/useMonitoring";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export function MonitoringControl({ vehicleId }: { vehicleId: string }) {
  const current = useCurrentMonitoring(vehicleId);
  const start = useStartMonitoring(vehicleId);
  const stop = useStopMonitoring(vehicleId);
  const active = Boolean(current.data);
  const pending = start.isPending || stop.isPending;
  const error = start.error ?? stop.error ?? current.error;

  const handleStop = () => {
    if (
      window.confirm(
        "Kết thúc phiên giám sát hiện tại? Dữ liệu cảm biến sau đó vẫn được lưu nhưng không thuộc chuyến này.",
      )
    ) {
      stop.mutate();
    }
  };

  return (
    <Card className="mb-6 max-w-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                active
                  ? "bg-status-ok shadow-[0_0_12px_rgba(0,255,136,0.7)]"
                  : "bg-status-offline"
              }`}
            />
            <h2 className="font-semibold">
              {active ? "Đang giám sát chuyến xe" : "Chưa bắt đầu giám sát"}
            </h2>
          </div>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">
            {active
              ? "Dữ liệu nhiệt độ, rung chấn và GPS đang được tính vào phiên hoạt động này."
              : "Cảm biến vẫn gửi dữ liệu bình thường. Nhấn bắt đầu khi xe chuẩn bị thực hiện chuyến giao hàng."}
          </p>
          {current.data && (
            <div className="mt-3 flex items-center gap-2 text-sm text-cyan-300">
              <Clock3 size={15} />
              Bắt đầu lúc {formatDate(current.data.startedAt)}
            </div>
          )}
          {error && (
            <p className="mt-3 text-sm text-status-critical">
              {getApiErrorMessage(error)}
            </p>
          )}
        </div>

        {active ? (
          <Button variant="danger" disabled={pending} onClick={handleStop}>
            <Square className="mr-2 inline" size={15} />
            {stop.isPending ? "Đang kết thúc..." : "Kết thúc giám sát"}
          </Button>
        ) : (
          <Button
            disabled={pending || current.isLoading}
            onClick={() => start.mutate()}
          >
            <Play className="mr-2 inline" size={16} />
            {start.isPending ? "Đang bắt đầu..." : "Bắt đầu giám sát"}
          </Button>
        )}
      </div>
    </Card>
  );
}
