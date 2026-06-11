"use client";

import L from "leaflet";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { Vehicle } from "@/types";
import { displayTemperature } from "@/lib/utils";

const fallback: [number, number] = [10.7769, 106.7009];
const colors = { ACTIVE: "#00ff88", INACTIVE: "#8892a4" };

export function MapCanvas({ vehicles }: { vehicles: Vehicle[] }) {
  const located = vehicles.filter(
    (
      vehicle,
    ): vehicle is Vehicle & { currentLat: number; currentLng: number } =>
      typeof vehicle.currentLat === "number" &&
      typeof vehicle.currentLng === "number",
  );
  const center: L.LatLngExpression = located.length
    ? [located[0].currentLat, located[0].currentLng]
    : fallback;

  return (
    <MapContainer
      center={center}
      zoom={located.length ? 11 : 6}
      scrollWheelZoom
      className="z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {located.map((vehicle) => (
        <CircleMarker
          key={vehicle._id}
          center={[vehicle.currentLat, vehicle.currentLng]}
          pathOptions={{
            color: colors[vehicle.status],
            fillColor: colors[vehicle.status],
            fillOpacity: 0.72,
          }}
          radius={9}
        >
          <Popup>
            <strong>{vehicle.vehicleCode}</strong>
            <br />
            Nhiệt độ: {displayTemperature(vehicle.currentTemp)}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
