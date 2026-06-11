"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { Header } from "./Header";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";
import { Skeleton } from "@/components/ui/Skeleton";

const DRIVER_BLOCKED_EXACT_PATHS = ["/overview", "/users", "/vehicles"];
const DRIVER_BLOCKED_PREFIXES = ["/overview/", "/users/"];

function isDriverBlockedPath(pathname: string): boolean {
  return (
    DRIVER_BLOCKED_EXACT_PATHS.includes(pathname) ||
    DRIVER_BLOCKED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);
  const pathname = usePathname();
  const router = useRouter();
  const isForbidden =
    user?.role === "DRIVER" && isDriverBlockedPath(pathname);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (isForbidden) {
      router.replace(
        user.assignedVehicleId
          ? `/vehicles/${user.assignedVehicleId}`
          : "/settings",
      );
    }
  }, [hydrated, isForbidden, router, user]);

  if (!hydrated || !user || isForbidden) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ocean-950">
        <Skeleton className="h-12 w-52" />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-ocean-950">
      <Sidebar user={user} />
      <div className="min-h-screen pb-20 md:ml-64 md:pb-0">
        <Header user={user} />
        <main className="p-4 md:p-7">{children}</main>
      </div>
      <MobileNav user={user} />
    </div>
  );
}
