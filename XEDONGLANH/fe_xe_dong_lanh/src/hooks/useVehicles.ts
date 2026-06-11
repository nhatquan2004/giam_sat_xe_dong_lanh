"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { deleteData, getData, patchData, postData } from "@/lib/api";
import { useVehicleStore } from "@/store/useVehicleStore";
import { Alert, EventLog, Telemetry, Vehicle, VehicleInput } from "@/types";

export function useVehicles() {
  const setVehicles = useVehicleStore((state) => state.setVehicles);
  const stored = useVehicleStore((state) => state.vehicles);
  const query = useQuery({
    queryKey: ["vehicles"],
    queryFn: () => getData<Vehicle[]>("/vehicles"),
  });
  useEffect(() => {
    if (query.data) setVehicles(query.data);
  }, [query.data, setVehicles]);
  return {
    ...query,
    vehicles: Object.values(stored).length
      ? Object.values(stored)
      : (query.data ?? []),
  };
}

export function useVehicle(id: string) {
  const updateVehicle = useVehicleStore((state) => state.updateVehicle);
  const query = useQuery({
    queryKey: ["vehicles", id],
    queryFn: () => getData<Vehicle>(`/vehicles/${id}`),
    enabled: Boolean(id),
  });
  useEffect(() => {
    if (query.data) updateVehicle(query.data);
  }, [query.data, updateVehicle]);
  return query;
}

export function useTelemetry(id: string) {
  return useQuery({
    queryKey: ["telemetry", id],
    queryFn: () => getData<Telemetry[]>(`/vehicles/${id}/telemetry?limit=1000`),
    enabled: Boolean(id),
    select: (data) =>
      [...data].map((item) => ({
        ...item,
        vibration: item.vibrationPeak ?? item.vibration,
      })),
  });
}

export function useVehicleAlerts(id: string) {
  return useQuery({
    queryKey: ["alerts", id],
    queryFn: () => getData<Alert[]>(`/vehicles/${id}/alerts`),
    enabled: Boolean(id),
  });
}

export function useVehicleEvents(id: string) {
  return useQuery({
    queryKey: ["events", id],
    queryFn: () => getData<EventLog[]>(`/vehicles/${id}/events`),
    enabled: Boolean(id),
  });
}

export function useCreateVehicle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: VehicleInput) =>
      postData<Vehicle, VehicleInput>("/vehicles", input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}

export function useUpdateVehicle(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<VehicleInput>) =>
      patchData<Vehicle, Partial<VehicleInput>>(`/vehicles/${id}`, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["vehicles"] });
      void client.invalidateQueries({ queryKey: ["vehicles", id] });
    },
  });
}

export function useDeleteVehicle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      deleteData<{ deleted: true }>(`/vehicles/${id}`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}
