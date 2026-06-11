import { clsx, type ClassValue } from "clsx";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { AlertType, UserRole, VehicleStatus } from "@/types";

export interface TemperatureThresholds {
  safe: number;
  warning: number;
  critical: number;
}

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function temperatureTone(
  value?: number,
  thresholds?: TemperatureThresholds,
): string {
  if (value === undefined) return "text-status-offline";
  if (!thresholds) {
    if (value > 0) return "text-status-critical";
    if (value > -5) return "text-status-warning";
    return "text-status-ok";
  }
  if (value > thresholds.critical) return "text-status-critical";
  if (value > thresholds.warning) return "text-status-warning";
  return "text-status-ok";
}

export function statusTone(status: VehicleStatus): "ok" | "offline" {
  if (status === "ACTIVE") return "ok";
  return "offline";
}

export function alertTone(type: AlertType): "warning" | "critical" {
  return type.includes("CRITICAL") ||
    type === "CONNECTION_LOST" ||
    type === "ROLLOVER"
    ? "critical"
    : "warning";
}

export function statusLabel(status: VehicleStatus): string {
  return {
    ACTIVE: "Đang hoạt động",
    INACTIVE: "Không hoạt động",
  }[status];
}

export function roleLabel(role?: UserRole): string {
  if (!role) return "--";
  return role === "ADMIN" ? "Quản trị viên" : "Tài xế";
}

export function alertLabel(type: AlertType): string {
  return (
    {
      TEMP_WARNING: "Nhiệt độ cảnh báo",
      TEMP_CRITICAL: "Nhiệt độ nguy cấp",
      VIBRATION_WARNING: "Rung chấn cảnh báo",
      VIBRATION_CRITICAL: "Rung chấn nguy cấp",
      SHOCK: "Va đập mạnh",
      ROLLOVER: "Nguy cơ lật xe",
      CONNECTION_LOST: "Mất kết nối",
    }[type] ?? type
  );
}

export function eventLabel(type: string): string {
  return (
    {
      ALERT_CREATED: "Tạo cảnh báo",
      ALERT_ACKNOWLEDGED: "Xác nhận cảnh báo",
      ALERT_UPDATED: "Cập nhật cảnh báo",
      DRIVER_ASSIGNED: "Phân công tài xế",
      VEHICLE_CREATED: "Tạo xe",
      VEHICLE_UPDATED: "Cập nhật xe",
      VEHICLE_DELETED: "Xóa xe",
      VEHICLE_STATUS_CHANGED: "Thay đổi trạng thái",
      MONITORING_STARTED: "Bắt đầu giám sát",
      MONITORING_STOPPED: "Kết thúc giám sát",
    }[type] ?? type
  );
}

export function formatDate(value?: string): string {
  if (!value) return "--";
  return format(new Date(value), "dd/MM/yyyy HH:mm", { locale: vi });
}

export function timeAgo(value?: string): string {
  if (!value) return "Chưa cập nhật";
  return formatDistanceToNow(new Date(value), { addSuffix: true, locale: vi });
}

export function displayTemperature(value?: number): string {
  return value === undefined ? "--" : `${value.toFixed(1)} °C`;
}
