export type UserRole = "ADMIN" | "DRIVER";
export type VehicleStatus = "ACTIVE" | "INACTIVE";
export type MonitoringSessionStatus = "ACTIVE" | "COMPLETED";
export type AlertType =
  | "TEMP_WARNING"
  | "TEMP_CRITICAL"
  | "VIBRATION_WARNING"
  | "VIBRATION_CRITICAL"
  | "SHOCK"
  | "ROLLOVER"
  | "CONNECTION_LOST";

export interface User {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  assignedVehicleId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  _id: string;
  vehicleCode: string;
  licensePlate: string;
  driverName?: string;
  assignedDriverId?: string;
  currentTemp?: number;
  currentLat?: number;
  currentLng?: number;
  lastSeen?: string;
  activeSessionId?: string;
  status: VehicleStatus;
  speed?: number;
  temperatureSafeThreshold: number;
  temperatureWarningThreshold: number;
  temperatureCriticalThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleInput {
  vehicleCode: string;
  licensePlate: string;
  driverName?: string;
  temperatureSafeThreshold: number;
  temperatureWarningThreshold: number;
  temperatureCriticalThreshold: number;
}

export interface Telemetry {
  _id: string;
  vehicleId: string;
  sessionId?: string;
  timestamp: string;
  temperature: number;
  vibration: number;
  vibrationPeak?: number;
  vibrationDelta?: number;
  rollDeg?: number;
  pitchDeg?: number;
  shockDetected?: boolean;
  rolloverDetected?: boolean;
  lat: number;
  lng: number;
  speed: number;
  engineStatus: "on" | "off";
}

export interface MonitoringSession {
  _id: string;
  vehicleId: string;
  driverId: string;
  startedAt: string;
  endedAt?: string;
  status: MonitoringSessionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface NumericReportStats {
  average: number | null;
  minimum: number | null;
  maximum: number | null;
}

export interface SessionReportSummary {
  sessionId: string;
  vehicleId: string;
  vehicleCode: string;
  licensePlate: string;
  driverId: string;
  driverName: string;
  startedAt: string;
  endedAt?: string;
  status: MonitoringSessionStatus;
  durationMinutes: number;
  distanceKm: number;
  telemetryCount: number;
  temperature: NumericReportStats;
  vibration: NumericReportStats;
  maxSpeed: number | null;
  alertCount: number;
}

export interface SessionReportDetail extends SessionReportSummary {
  alertsByType: Record<AlertType, number>;
  telemetry: Telemetry[];
  alerts: Alert[];
}

export interface PaginatedReports {
  items: SessionReportSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface TelemetryUpdate {
  vehicleId: string;
  vehicleCode?: string;
  temperature: number;
  vibration: number;
  lat: number;
  lng: number;
  timestamp: string;
}

export interface Alert {
  _id: string;
  vehicleId: string;
  type: AlertType;
  message: string;
  value: number;
  threshold: number;
  isAcknowledged: boolean;
  acknowledgedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AlertUpdate {
  alertId: string;
  vehicleId: string;
  type: AlertType;
  message: string;
  value: number;
}

export interface MonitoringActivityUpdate {
  vehicleId: string;
  vehicleCode: string;
  driverName: string;
  action: "STARTED" | "STOPPED";
  timestamp: string;
}

export type RealtimeNotification =
  | {
      id: string;
      kind: "SENSOR_ALERT";
      title: string;
      message: string;
      createdAt: string;
      vehicleId: string;
      severity: "warning" | "critical";
    }
  | {
      id: string;
      kind: "MONITORING_ACTIVITY";
      title: string;
      message: string;
      createdAt: string;
      vehicleId: string;
      severity: "info" | "success";
    };

export interface EventLog {
  _id: string;
  vehicleId: string;
  userId?: string;
  eventType: string;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface AuthResult {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface PaginatedUsers {
  items: User[];
  total: number;
  page: number;
  limit: number;
}
