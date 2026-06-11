"use client";

import { create } from "zustand";
import { TelemetryUpdate, Vehicle, VehicleStatus } from "@/types";

interface VehicleState {
  vehicles: Record<string, Vehicle>;
  setVehicles: (vehicles: Vehicle[]) => void;
  updateVehicle: (vehicle: Vehicle) => void;
  updateTelemetry: (telemetry: TelemetryUpdate) => void;
  updateStatus: (vehicleId: string, status: VehicleStatus) => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  vehicles: {},
  setVehicles: (vehicles) =>
    set({
      vehicles: Object.fromEntries(
        vehicles.map((vehicle) => [vehicle._id, vehicle]),
      ),
    }),
  updateVehicle: (vehicle) =>
    set((state) => ({
      vehicles: { ...state.vehicles, [vehicle._id]: vehicle },
    })),
  updateTelemetry: (telemetry) =>
    set((state) => {
      const vehicle = state.vehicles[telemetry.vehicleId];
      if (!vehicle) return state;
      return {
        vehicles: {
          ...state.vehicles,
          [telemetry.vehicleId]: {
            ...vehicle,
            currentTemp: telemetry.temperature,
            currentLat: telemetry.lat,
            currentLng: telemetry.lng,
            lastSeen: telemetry.timestamp,
            temperatureSafeThreshold: vehicle.temperatureSafeThreshold ?? -18,
            temperatureWarningThreshold:
              vehicle.temperatureWarningThreshold ?? -5,
            temperatureCriticalThreshold:
              vehicle.temperatureCriticalThreshold ?? 0,
          },
        },
      };
    }),
  updateStatus: (vehicleId, status) =>
    set((state) => {
      const vehicle = state.vehicles[vehicleId];
      if (!vehicle) return state;
      return {
        vehicles: { ...state.vehicles, [vehicleId]: { ...vehicle, status } },
      };
    }),
}));
