"use client";

import { Pencil, Plus, Trash2, UserCircle2 } from "lucide-react";
import { useState } from "react";
import { PageHeading } from "@/components/dashboard/PageHeading";
import { UserModal } from "@/components/users/UserModal";
import { UserEditModal } from "@/components/users/UserEditModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuthStore } from "@/store/useAuthStore";
import {
  useAssignVehicle,
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from "@/hooks/useUsers";
import { useVehicles } from "@/hooks/useVehicles";
import { formatDate, roleLabel } from "@/lib/utils";
import { User } from "@/types";

export default function UsersPage() {
  const isAdmin = useAuthStore((state) => state.user?.role === "ADMIN");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const users = useUsers(isAdmin);
  const { vehicles } = useVehicles();
  const create = useCreateUser();
  const assign = useAssignVehicle();
  const update = useUpdateUser();
  const remove = useDeleteUser();

  if (!isAdmin)
    return <p className="text-sm text-white/50">Đang chuyển hướng...</p>;
  return (
    <>
      <PageHeading
        eyebrow="Phân quyền vận hành"
        title="Người dùng"
        description="Quản lý tài khoản và phân công phương tiện cho tài xế."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-2 inline" size={16} />
            Tạo người dùng
          </Button>
        }
      />
      {open && (
        <UserModal
          pending={create.isPending}
          onClose={() => setOpen(false)}
          onSubmit={(values) =>
            create.mutate(values, { onSuccess: () => setOpen(false) })
          }
        />
      )}
      {editing && (
        <UserEditModal
          user={editing}
          pending={update.isPending}
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            update.mutate(
              { id: editing._id, values },
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      )}
      <Card className="overflow-x-auto">
        {users.isLoading ? (
          <Skeleton className="m-5 h-44" />
        ) : (
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="p-4">Tên</th>
                <th className="p-4">Email</th>
                <th className="p-4">Vai trò</th>
                <th className="p-4">Xe được gán</th>
                <th className="p-4">Ngày tạo</th>
                <th className="p-4">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {(users.data?.items ?? []).map((user) => (
                <tr key={user._id} className="border-t border-cyan-400/10">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <UserCircle2 className="text-cyan-400" />
                      <span>{user.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-white/60">{user.email}</td>
                  <td className="p-4">
                    <Badge tone={user.role === "ADMIN" ? "info" : "ok"}>
                      {roleLabel(user.role)}
                    </Badge>
                  </td>
                  <td className="p-4">
                    {user.role === "DRIVER" ? (
                      <select
                        className="ocean-input min-w-44 py-2"
                        value={user.assignedVehicleId ?? ""}
                        onChange={(event) => {
                          if (event.target.value)
                            assign.mutate({
                              userId: user._id,
                              vehicleId: event.target.value,
                            });
                        }}
                      >
                        <option value="">Chọn xe</option>
                        {vehicles.map((vehicle) => (
                          <option key={vehicle._id} value={vehicle._id}>
                            {vehicle.vehicleCode}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-white/35">Không áp dụng</span>
                    )}
                  </td>
                  <td className="p-4 text-white/45">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        className="p-2"
                        aria-label="Sửa người dùng"
                        onClick={() => setEditing(user)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        variant="danger"
                        className="p-2"
                        aria-label="Xóa người dùng"
                        onClick={() => {
                          if (window.confirm(`Xóa tài khoản ${user.name}?`))
                            remove.mutate(user._id);
                        }}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
