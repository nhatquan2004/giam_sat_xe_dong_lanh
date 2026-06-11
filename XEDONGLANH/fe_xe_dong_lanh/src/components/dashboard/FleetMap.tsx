"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Skeleton";
import { Vehicle } from "@/types";

const MapCanvas = dynamic(
  () => import("./MapCanvas").then((module) => module.MapCanvas),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full" />,
  },
);

export function FleetMap({ vehicles }: { vehicles: Vehicle[] }) {
  return (
    <div className="h-[360px] overflow-hidden rounded-xl">
      <MapCanvas vehicles={vehicles} />
    </div>
  );
}
