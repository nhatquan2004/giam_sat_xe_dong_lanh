"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Snowflake } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRegister } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

const schema = z
  .object({
    name: z.string().min(2, "Họ tên cần ít nhất 2 ký tự"),
    email: z.string().email("Email không hợp lệ"),
    password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu xác nhận không khớp",
  });

type RegisterValues = z.infer<typeof schema>;

export function RegisterForm() {
  const registration = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({ resolver: zodResolver(schema) });

  return (
    <Card className="relative w-full max-w-md border-cyan-400/20 p-8 shadow-accent">
      <div className="mb-7 flex flex-col items-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-400">
          <Snowflake size={30} />
        </div>
        <h1 className="text-2xl font-semibold">Tạo tài khoản</h1>
        <p className="mt-2 text-sm text-white/55">
          Đăng ký tài khoản tài xế Xe Đông Lạnh
        </p>
      </div>

      <form
        className="space-y-4"
        method="post"
        onSubmit={handleSubmit((values) =>
          registration.mutate({
            name: values.name,
            email: values.email,
            password: values.password,
          }),
        )}
      >
        <label className="block text-sm text-white/70">
          Họ tên
          <Input
            className="mt-2"
            autoComplete="name"
            placeholder="Nguyễn Văn Tài"
            {...register("name")}
          />
          {errors.name && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.name.message}
            </span>
          )}
        </label>
        <label className="block text-sm text-white/70">
          Email
          <Input
            className="mt-2"
            autoComplete="email"
            placeholder="driver@xedonglanh.vn"
            {...register("email")}
          />
          {errors.email && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.email.message}
            </span>
          )}
        </label>
        <label className="block text-sm text-white/70">
          Mật khẩu
          <Input
            className="mt-2"
            type="password"
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự"
            {...register("password")}
          />
          {errors.password && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.password.message}
            </span>
          )}
        </label>
        <label className="block text-sm text-white/70">
          Xác nhận mật khẩu
          <Input
            className="mt-2"
            type="password"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.confirmPassword.message}
            </span>
          )}
        </label>
        {registration.isError && (
          <p className="rounded-lg border border-status-critical/20 bg-status-critical/10 p-3 text-sm text-status-critical">
            Không thể đăng ký. Email có thể đã được sử dụng.
          </p>
        )}
        <Button
          className="mt-2 w-full"
          type="submit"
          disabled={registration.isPending}
        >
          {registration.isPending
            ? "Đang tạo tài khoản..."
            : "Đăng ký và đăng nhập"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-white/55">
        Đã có tài khoản?{" "}
        <Link
          className="font-medium text-cyan-300 hover:text-cyan-400"
          href="/login"
        >
          Đăng nhập
        </Link>
      </p>
    </Card>
  );
}
