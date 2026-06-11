import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-cyan-400 text-ocean-950 shadow-accent hover:bg-cyan-300",
        variant === "secondary" &&
          "border border-ocean-600 bg-ocean-800 text-white hover:border-cyan-400/40",
        variant === "danger" &&
          "bg-status-critical/15 text-status-critical hover:bg-status-critical/25",
        variant === "ghost" &&
          "text-white/60 hover:bg-ocean-700 hover:text-white",
        className,
      )}
      {...props}
    />
  );
}
