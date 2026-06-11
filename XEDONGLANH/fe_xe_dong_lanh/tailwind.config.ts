import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ocean: {
          950: "#020810",
          900: "#030b1a",
          800: "#071428",
          700: "#0a1f3d",
          600: "#0d2952",
        },
        cyan: {
          400: "#00b4ff",
          300: "#33c4ff",
          glow: "rgba(0,180,255,0.15)",
        },
        status: {
          ok: "#00ff88",
          warning: "#ffb800",
          critical: "#ff3b5c",
          offline: "#8892a4",
        },
      },
      boxShadow: {
        glow: "0 0 20px rgba(0,180,255,0.08)",
        accent: "0 0 30px rgba(0,180,255,0.22)",
      },
      keyframes: {
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0)" },
          "50%": { transform: "translate3d(30px,-22px,0)" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
      },
      animation: {
        drift: "drift 14s ease-in-out infinite",
        scan: "scan 9s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
