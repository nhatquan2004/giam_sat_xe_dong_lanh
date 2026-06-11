"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { VehicleForm } from "@/components/dashboard/VehicleForm";
import { VehicleCard } from "@/components/dashboard/VehicleCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useCreateVehicle,
  useDeleteVehicle,
  useVehicles,
} from "@/hooks/useVehicles";
import { getApiErrorMessage } from "@/lib/api";

export default function VehiclesPage() {
  const [creating, setCreating] = useState(false);
  const { vehicles, isLoading } = useVehicles();
  const create = useCreateVehicle();
  const remove = useDeleteVehicle();
  return (
    <>
      <PageHeading
        eyebrow="Quản lý tài sản"
        title="Danh sách xe"
        description="Tạo xe, theo dõi trạng thái hoặc mở chi tiết dữ liệu IoT."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 inline" size={16} />
            Thêm xe
          </Button>
        }
      />
      {creating && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6">
            <div className="mb-5 flex justify-between">
              <h2 className="text-lg font-medium">Thêm xe mới</h2>
              <button onClick={() => setCreating(false)}>
                <X size={18} />
              </button>
            </div>
            <VehicleForm
              pending={create.isPending}
              error={create.isError ? getApiErrorMessage(create.error) : undefined}
              submitLabel="Tạo xe"
              onCancel={() => setCreating(false)}
              onSubmit={(values) =>
                create.mutate(values, { onSuccess: () => setCreating(false) })
              }
            />
          </Card>
        </div>
      )}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vehicle) => (
            <div key={vehicle._id} className="relative">
              <VehicleCard vehicle={vehicle} />
              <button
                aria-label="Xóa xe"
                className="absolute bottom-4 right-4 rounded-lg bg-status-critical/10 p-2 text-status-critical transition hover:bg-status-critical/20"
                onClick={(event) => {
                  event.preventDefault();
                  if (window.confirm(`Xóa xe ${vehicle.vehicleCode}?`))
                    remove.mutate(vehicle._id);
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {!vehicles.length && (
            <p className="text-sm text-white/45">
              Chưa có xe nào trong hệ thống.
            </p>
          )}
        </div>
      )}
    </>
  );
}
