import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  tone?: "ok" | "warning" | "critical" | "offline" | "info";
}

export function Badge({ children, tone = "info" }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        tone === "ok" && "border-status-ok/20 bg-status-ok/10 text-status-ok",
        tone === "warning" &&
          "border-status-warning/20 bg-status-warning/10 text-status-warning",
        tone === "critical" &&
          "border-status-critical/20 bg-status-critical/10 text-status-critical",
        tone === "offline" &&
          "border-status-offline/20 bg-status-offline/10 text-status-offline",
        tone === "info" && "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
      )}
    >
      {children}
    </span>
  );
}
