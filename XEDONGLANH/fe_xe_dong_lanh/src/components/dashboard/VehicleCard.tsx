"use client";

import Link from "next/link";
import { Gauge, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  displayTemperature,
  statusTone,
  temperatureTone,
  timeAgo,
} from "@/lib/utils";
import { Vehicle } from "@/types";

const labels = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Không hoạt động",
};

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return (
    <Link href={`/vehicles/${vehicle._id}`}>
      <Card className="ocean-card-hover h-full p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg font-semibold">{vehicle.vehicleCode}</p>
            <p className="mt-1 text-xs text-white/45">{vehicle.licensePlate}</p>
          </div>
          <Badge tone={statusTone(vehicle.status)}>
            {labels[vehicle.status]}
          </Badge>
        </div>
        <p
          className={`mt-6 text-4xl font-semibold tracking-tight ${temperatureTone(vehicle.currentTemp)}`}
        >
          {displayTemperature(vehicle.currentTemp)}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-cyan-400/10 pt-4 text-xs text-white/55">
          <span className="flex items-center gap-2">
            <UserRound size={14} />
            {vehicle.driverName ?? "Chưa gán"}
          </span>
          <span className="flex items-center gap-2">
            <Gauge size={14} />
            {vehicle.speed ?? "--"} km/h
          </span>
        </div>
        <p className="mt-4 text-xs text-white/35">
          Cập nhật {timeAgo(vehicle.lastSeen)}
        </p>
      </Card>
    </Link>
  );
}
