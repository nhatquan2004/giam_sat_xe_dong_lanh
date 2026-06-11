"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteData, getData, patchData, postData } from "@/lib/api";
import { PaginatedUsers, User, UserRole } from "@/types";

export interface UserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdateInput {
  name: string;
  email: string;
  role: UserRole;
}

export function useUsers(enabled = true) {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => getData<PaginatedUsers>("/users?page=1&limit=100"),
    enabled,
  });
}

export function useCreateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UserInput) => postData<User, UserInput>("/users", body),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useAssignVehicle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      vehicleId,
    }: {
      userId: string;
      vehicleId: string;
    }) =>
      patchData<User, { vehicleId: string }>(
        `/users/${userId}/assign-vehicle`,
        { vehicleId },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["users"] });
      void client.invalidateQueries({ queryKey: ["vehicles"] });
    },
  });
}

export function useUpdateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: UserUpdateInput }) =>
      patchData<User, UserUpdateInput>(`/users/${id}`, values),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useDeleteUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteData<{ deleted: true }>(`/users/${id}`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["users"] });
      void client.invalidateQueries({ queryKey: ["vehicles"] });
    },
  });
}
