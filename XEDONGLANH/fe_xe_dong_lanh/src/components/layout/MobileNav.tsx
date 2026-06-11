"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { User } from "@/types";
import { navItems } from "./nav-items";

export function MobileNav({ user }: { user: User }) {
  const pathname = usePathname();
  const items = navItems(user);
  const visibleItems =
    user.role === "ADMIN"
      ? items.filter((item) =>
          [
            "/overview",
            "/vehicles",
            "/alerts",
            "/reports",
            "/settings",
          ].includes(item.href),
        )
      : items.slice(0, 5);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-cyan-400/15 bg-ocean-900/95 p-2 backdrop-blur md:hidden">
      {visibleItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={label}
          href={href}
          className={cn(
            "flex min-w-14 flex-col items-center gap-1 rounded-lg p-2 text-[10px] text-white/50",
            href.split("#")[0] === pathname && "bg-cyan-400/10 text-cyan-300",
          )}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
