"use client";

import { io, Socket } from "socket.io-client";
import {
  AlertUpdate,
  MonitoringActivityUpdate,
  TelemetryUpdate,
  VehicleStatus,
} from "@/types";

export interface ServerToClientEvents {
  "telemetry:update": (data: TelemetryUpdate) => void;
  "alert:new": (data: AlertUpdate) => void;
  "monitoring:activity": (data: MonitoringActivityUpdate) => void;
  "vehicle:status": (data: {
    vehicleId: string;
    status: VehicleStatus;
  }) => void;
}

export function createMonitoringSocket(
  token: string,
): Socket<ServerToClientEvents> {
  return io(
    `${process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001"}/monitoring`,
    {
      auth: { token },
      transports: ["websocket"],
    },
  );
}
