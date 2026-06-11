"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Vehicle, VehicleInput } from "@/types";

const schema = z
  .object({
    vehicleCode: z
      .string()
      .min(2, "Mã xe cần ít nhất 2 ký tự")
      .max(30, "Mã xe tối đa 30 ký tự")
      .regex(/^[A-Za-z0-9-]+$/, "Mã xe chỉ gồm chữ, số và dấu gạch nối"),
    licensePlate: z.string().min(4, "Biển số cần ít nhất 4 ký tự"),
    driverName: z.string().optional(),
    temperatureSafeThreshold: z.coerce.number(),
    temperatureWarningThreshold: z.coerce.number(),
    temperatureCriticalThreshold: z.coerce.number(),
  })
  .superRefine((values, context) => {
    if (values.temperatureSafeThreshold >= values.temperatureWarningThreshold) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["temperatureWarningThreshold"],
        message: "Ngưỡng cảnh báo phải lớn hơn ngưỡng an toàn",
      });
    }
    if (
      values.temperatureWarningThreshold >= values.temperatureCriticalThreshold
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["temperatureCriticalThreshold"],
        message: "Ngưỡng nguy cấp phải lớn hơn ngưỡng cảnh báo",
      });
    }
  });

interface VehicleFormProps {
  initial?: Vehicle;
  submitLabel: string;
  pending: boolean;
  error?: string;
  onSubmit: (value: VehicleInput) => void;
  onCancel?: () => void;
}

export function VehicleForm({
  initial,
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: VehicleFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VehicleInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      vehicleCode: initial?.vehicleCode ?? "",
      licensePlate: initial?.licensePlate ?? "",
      driverName: initial?.driverName ?? "",
      temperatureSafeThreshold: initial?.temperatureSafeThreshold ?? -18,
      temperatureWarningThreshold:
        initial?.temperatureWarningThreshold ?? -5,
      temperatureCriticalThreshold:
        initial?.temperatureCriticalThreshold ?? 0,
    },
  });
  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <label className="block text-sm text-white/60">
        Mã xe
        <Input
          className="mt-2"
          placeholder="XDL-001 hoặc 123jshjsf"
          {...register("vehicleCode")}
        />
        {errors.vehicleCode && (
          <span className="mt-1.5 block text-xs text-status-critical">
            {errors.vehicleCode.message}
          </span>
        )}
      </label>
      <label className="block text-sm text-white/60">
        Biển số
        <Input
          className="mt-2"
          placeholder="51C-123.45"
          {...register("licensePlate")}
        />
        {errors.licensePlate && (
          <span className="mt-1.5 block text-xs text-status-critical">
            {errors.licensePlate.message}
          </span>
        )}
      </label>
      <label className="block text-sm text-white/60">
        Tên tài xế hiển thị
        <Input
          className="mt-2"
          placeholder="Chưa gán"
          {...register("driverName")}
        />
      </label>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block text-sm text-white/60">
          Ngưỡng AN TOÀN (°C)
          <Input
            className="mt-2"
            type="number"
            step="0.1"
            placeholder="-18"
            {...register("temperatureSafeThreshold")}
          />
          {errors.temperatureSafeThreshold && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.temperatureSafeThreshold.message}
            </span>
          )}
        </label>
        <label className="block text-sm text-white/60">
          Ngưỡng CẢNH BÁO (°C)
          <Input
            className="mt-2"
            type="number"
            step="0.1"
            placeholder="-5"
            {...register("temperatureWarningThreshold")}
          />
          {errors.temperatureWarningThreshold && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.temperatureWarningThreshold.message}
            </span>
          )}
        </label>
        <label className="block text-sm text-white/60">
          Ngưỡng NGUY CẤP (°C)
          <Input
            className="mt-2"
            type="number"
            step="0.1"
            placeholder="0"
            {...register("temperatureCriticalThreshold")}
          />
          {errors.temperatureCriticalThreshold && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.temperatureCriticalThreshold.message}
            </span>
          )}
        </label>
      </div>
      {error && (
        <p className="rounded-lg border border-status-critical/20 bg-status-critical/10 p-3 text-sm text-status-critical">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Hủy
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
