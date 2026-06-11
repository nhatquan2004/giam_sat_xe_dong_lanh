"use client";

import { useEffect, useState } from "react";
import { EventLogTable } from "@/components/dashboard/EventLogTable";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useVehicleEvents, useVehicles } from "@/hooks/useVehicles";
import { useAuthStore } from "@/store/useAuthStore";

export default function EventsPage() {
  const user = useAuthStore((state) => state.user);
  const { vehicles } = useVehicles();
  const [vehicleId, setVehicleId] = useState(user?.assignedVehicleId ?? "");
  useEffect(() => {
    if (!vehicleId && vehicles[0]) setVehicleId(vehicles[0]._id);
  }, [vehicleId, vehicles]);
  const events = useVehicleEvents(vehicleId);
  return (
    <>
      <PageHeading
        eyebrow="Truy vết hoạt động"
        title="Nhật ký sự kiện"
        description="Theo dõi cảnh báo, phân công tài xế và thay đổi trạng thái xe."
      />
      {user?.role === "ADMIN" && (
        <Card className="mb-5 p-4">
          <label className="text-sm text-white/60">
            Xe cần xem
            <select
              className="ocean-input ml-4 inline-block w-auto min-w-48 py-2"
              value={vehicleId}
              onChange={(event) => setVehicleId(event.target.value)}
            >
              {vehicles.map((vehicle) => (
                <option key={vehicle._id} value={vehicle._id}>
                  {vehicle.vehicleCode}
                </option>
              ))}
            </select>
          </label>
        </Card>
      )}
      <Card className="overflow-hidden">
        {events.isLoading ? (
          <Skeleton className="m-5 h-48" />
        ) : (
          <EventLogTable events={events.data ?? []} />
        )}
      </Card>
    </>
  );
}
