"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { postData } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { AuthResult } from "@/types";

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload extends LoginPayload {
  name: string;
}

function destination(auth: AuthResult): string {
  return auth.user.role === "ADMIN" ? "/overview" : "/driver";
}

export function useLogin() {
  const login = useAuthStore((state) => state.login);
  const router = useRouter();
  return useMutation({
    mutationFn: (payload: LoginPayload) =>
      postData<AuthResult, LoginPayload>("/auth/login", payload),
    onSuccess: (auth) => {
      login(auth.user, auth.access_token);
      router.replace(destination(auth));
    },
  });
}

export function useRegister() {
  const login = useAuthStore((state) => state.login);
  const router = useRouter();
  return useMutation({
    mutationFn: (payload: RegisterPayload) =>
      postData<AuthResult, RegisterPayload>("/auth/register", payload),
    onSuccess: (auth) => {
      login(auth.user, auth.access_token);
      router.replace(destination(auth));
    },
  });
}

export function useLogout() {
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  return useMutation({
    mutationFn: () => postData<{ loggedOut: true }>("/auth/logout"),
    onSettled: () => {
      logout();
      router.replace("/login");
    },
  });
}
