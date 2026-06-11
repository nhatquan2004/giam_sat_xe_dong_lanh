"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Snowflake } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { useLogin } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

const schema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự"),
});

type LoginValues = z.infer<typeof schema>;

export function LoginForm() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  return (
    <Card className="relative w-full max-w-md border-cyan-400/20 p-8 shadow-accent">
      <div className="mb-8 flex flex-col items-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-400">
          <Snowflake size={30} />
        </div>
        <h1 className="text-2xl font-semibold">Xe Đông Lạnh</h1>
        <p className="mt-2 text-sm text-white/55">
          Trung tâm giám sát chuỗi lạnh
        </p>
      </div>

      <form
        className="space-y-5"
        method="post"
        onSubmit={handleSubmit((values) => login.mutate(values))}
      >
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
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            {...register("password")}
          />
          {errors.password && (
            <span className="mt-1.5 block text-xs text-status-critical">
              {errors.password.message}
            </span>
          )}
        </label>
        {login.isError && (
          <p className="rounded-lg border border-status-critical/20 bg-status-critical/10 p-3 text-sm text-status-critical">
            Đăng nhập thất bại. Kiểm tra email và mật khẩu.
          </p>
        )}
        <Button className="w-full" type="submit" disabled={login.isPending}>
          {login.isPending ? "Đang kết nối..." : "Đăng nhập hệ thống"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-white/55">
        Chưa có tài khoản?{" "}
        <Link
          className="font-medium text-cyan-300 hover:text-cyan-400"
          href="/register"
        >
          Đăng ký ngay
        </Link>
      </p>
    </Card>
  );
}
