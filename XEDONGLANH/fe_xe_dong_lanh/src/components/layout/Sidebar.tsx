"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";
import { User } from "@/types";
import { navItems } from "./nav-items";

export function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-cyan-400/10 bg-ocean-900 md:block">
      <div className="flex h-20 items-center gap-3 border-b border-cyan-400/10 px-6">
        <Snowflake className="text-cyan-400" />
        <div>
          <p className="font-semibold">Xe Đông Lạnh</p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-400">
            Trung tâm điều khiển
          </p>
        </div>
      </div>
      <nav className="space-y-1 p-4">
        {navItems(user).map(({ href, label, icon: Icon }) => {
          const active = href.split("#")[0] === pathname;
          return (
            <Link
              key={label}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-white/55 transition",
                active
                  ? "bg-cyan-400/10 text-cyan-300"
                  : "hover:bg-ocean-700 hover:text-white",
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
