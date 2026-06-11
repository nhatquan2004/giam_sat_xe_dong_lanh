"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { UserUpdateInput } from "@/hooks/useUsers";
import { User } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

const schema = z.object({
  name: z.string().min(2, "Tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  role: z.enum(["ADMIN", "DRIVER"]),
});

export function UserEditModal({
  user,
  pending,
  onClose,
  onSubmit,
}: {
  user: User;
  pending: boolean;
  onClose: () => void;
  onSubmit: (input: UserUpdateInput) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UserUpdateInput>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, email: user.email, role: user.role },
  });
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <Card className="w-full max-w-md p-6">
        <div className="mb-5 flex justify-between">
          <h2 className="text-xl font-medium">Sửa người dùng</h2>
          <button onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <label className="block text-sm text-white/60">
            Họ tên
            <Input className="mt-2" {...register("name")} />
            {errors.name && (
              <span className="mt-1 block text-xs text-status-critical">
                {errors.name.message}
              </span>
            )}
          </label>
          <label className="block text-sm text-white/60">
            Email
            <Input className="mt-2" {...register("email")} />
            {errors.email && (
              <span className="mt-1 block text-xs text-status-critical">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="block text-sm text-white/60">
            Vai trò
            <select className="ocean-input mt-2" {...register("role")}>
              <option value="DRIVER">Tài xế</option>
              <option value="ADMIN">Quản trị viên</option>
            </select>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
